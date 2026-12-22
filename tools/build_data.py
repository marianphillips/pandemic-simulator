"""Rebuilds pandemic_simulator/data from the official sources.

The app does not need this: the finished files are already in the repository.
Run it only to refresh them: python tools/build_data.py
"""

import csv
import io
import json
import urllib.request
import zipfile
from pathlib import Path

import numpy as np

COMMUTING_URL = "https://nmprod.dur.ac.uk/output/census/2011/wu03uk_la.zip"
NOMIS = "https://nmprod.dur.ac.uk/api/v01/dataset"
AREA_NAMES_URL = f"{NOMIS}/NM_1207_1/usual_residence/TYPE270.def.sdmx.json"
POPULATION_URL = (
    f"{NOMIS}/NM_2002_1/data.csv?geography=TYPE424&date=2025&gender=0&c_age=200"
    "&measures=20100&select=geography_code,geography_name,obs_value"
)
BOUNDARIES_URL = (
    "https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services/"
    "Local_Authority_Districts_DEC_2025_Boundaries_UK_BUC/FeatureServer/0/query"
    "?where=1%3D1&outFields=LAD25CD,LAD25NM&outSR=4326&f=geojson"
)
OUTPUT = Path(__file__).parent.parent / "pandemic_simulator" / "data"

# The commuting table reports these pairs together, so the map joins them too.
JOINED = {
    "E09000001": ("E09000033", "Westminster and City of London"),
    "E06000053": ("E06000052", "Cornwall and Isles of Scilly"),
}

# Two codes changed after a small boundary change; the population data has the old ones.
POPULATION_CODES = {"E08000016": "E08000038", "E08000019": "E08000039"}

# Areas in the 2011 commuting table whose name has changed or that have merged since.
# The Northern Ireland groups are approximate: a few parts of the old districts,
# mainly in Castlereagh and Lisburn, went to a different new district.
CURRENT_AREA = {
    "Westminster and City of London": ["Westminster,City of London"],
    "Cornwall and Isles of Scilly": ["Cornwall,Isles of Scilly"],
    "Folkestone and Hythe": ["Shepway"],
    "Vale of Glamorgan": ["The Vale of Glamorgan"],
    "Na h-Eileanan Siar": ["Eilean Siar"],
    "Cumberland": ["Allerdale", "Carlisle", "Copeland"],
    "Westmorland and Furness": ["Barrow-in-Furness", "Eden", "South Lakeland"],
    "North Yorkshire": [
        "Craven", "Hambleton", "Harrogate", "Richmondshire", "Ryedale", "Scarborough", "Selby",
    ],
    "North Northamptonshire": ["Corby", "East Northamptonshire", "Kettering", "Wellingborough"],
    "West Northamptonshire": ["Daventry", "Northampton", "South Northamptonshire"],
    "West Suffolk": ["Forest Heath", "St Edmundsbury"],
    "East Suffolk": ["Suffolk Coastal", "Waveney"],
    "Buckinghamshire": ["Aylesbury Vale", "Chiltern", "South Bucks", "Wycombe"],
    "Bournemouth, Christchurch and Poole": ["Bournemouth", "Christchurch", "Poole"],
    "Dorset": ["East Dorset", "North Dorset", "Purbeck", "West Dorset", "Weymouth and Portland"],
    "Somerset": ["Mendip", "Sedgemoor", "South Somerset", "Taunton Deane", "West Somerset"],
    "Antrim and Newtownabbey": ["Antrim", "Newtownabbey"],
    "Ards and North Down": ["Ards", "North Down"],
    "Armagh City, Banbridge and Craigavon": ["Armagh", "Banbridge", "Craigavon"],
    "Causeway Coast and Glens": ["Ballymoney", "Coleraine", "Limvady", "Moyle"],
    "Derry City and Strabane": ["Derry", "Strabane"],
    "Fermanagh and Omagh": ["Fermanagh", "Omagh"],
    "Lisburn and Castlereagh": ["Castlereagh", "Lisburn"],
    "Mid and East Antrim": ["Ballymena", "Carrickfergus", "Larne"],
    "Mid Ulster": ["Cookstown", "Dungannon", "Magherafelt"],
    "Newry, Mourne and Down": ["Down", "Newry and Mourne"],
}


def fetch(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=120) as response:
        return response.read()


def rounded(coordinates):
    """Three decimal places is under 120 metres, finer than the source boundaries."""
    if isinstance(coordinates[0], (int, float)):
        return [round(value, 3) for value in coordinates]
    return [rounded(part) for part in coordinates]


def read_boundaries() -> tuple[dict[str, str], dict[str, list]]:
    names, polygons = {}, {}
    for feature in json.loads(fetch(BOUNDARIES_URL))["features"]:
        code = feature["properties"]["LAD25CD"]
        shape = feature["geometry"]
        parts = shape["coordinates"]
        if shape["type"] == "Polygon":
            parts = [parts]
        target = JOINED.get(code, (code,))[0]
        polygons.setdefault(target, []).extend(rounded(parts))
        if code not in JOINED:
            names[code] = feature["properties"]["LAD25NM"]
    for code, name in JOINED.values():
        names[code] = name
    return dict(sorted(names.items())), polygons


def read_population(position: dict[str, int]) -> np.ndarray:
    population = np.zeros(len(position), dtype=np.int64)
    for row in csv.DictReader(io.StringIO(fetch(POPULATION_URL).decode())):
        code = POPULATION_CODES.get(row["GEOGRAPHY_CODE"], row["GEOGRAPHY_CODE"])
        population[position[JOINED.get(code, (code,))[0]]] += int(row["OBS_VALUE"])
    return population


def read_commuters(names: dict[str, str], position: dict[str, int]) -> np.ndarray:
    by_name = {name: position[code] for code, name in names.items()}
    for current, former in CURRENT_AREA.items():
        for name in former:
            by_name[name] = by_name[current]

    areas = json.loads(fetch(AREA_NAMES_URL))["structure"]["codelists"]["codelist"][0]["code"]
    lookup = {}
    for area in areas:
        notes = area["annotations"]["annotation"]
        code = next(n["annotationtext"] for n in notes if n["annotationtitle"] == "GeogCode")
        lookup[code] = by_name[area["description"]["value"]]

    commuters = np.zeros((len(position), len(position)), dtype=np.int32)
    with zipfile.ZipFile(io.BytesIO(fetch(COMMUTING_URL))) as archive:
        text = archive.read("wu03uk_la.csv").decode("utf-8-sig")
    for home, work, total, *_ in list(csv.reader(io.StringIO(text)))[1:]:
        # OD codes are workplaces that are not a UK council area.
        if not work.startswith("OD"):
            commuters[lookup[home], lookup[work]] += int(total)
    np.fill_diagonal(commuters, 0)
    return commuters


def main() -> None:
    names, polygons = read_boundaries()
    position = {code: index for index, code in enumerate(names)}
    population = read_population(position)
    commuters = read_commuters(names, position)
    if (population == 0).any() or (commuters.sum(axis=1) == 0).any():
        raise SystemExit("Some areas have no population or commuters. Check the sources.")

    OUTPUT.mkdir(exist_ok=True)
    np.savez_compressed(
        OUTPUT / "uk.npz",
        codes=np.array(list(names)),
        names=np.array(list(names.values())),
        population=population,
        commuters=commuters,
    )
    features = [
        {
            "type": "Feature",
            "properties": {"code": code, "name": name},
            "geometry": {"type": "MultiPolygon", "coordinates": polygons[code]},
        }
        for code, name in names.items()
    ]
    collection = {"type": "FeatureCollection", "features": features}
    (OUTPUT / "boundaries.geojson").write_text(
        json.dumps(collection, separators=(",", ":"), ensure_ascii=False), encoding="utf-8"
    )
    print(f"{len(names)} areas, {population.sum():,} people, {commuters.sum():,} commuters")


if __name__ == "__main__":
    main()
