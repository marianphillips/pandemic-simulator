"""Loads the official data bundled with the app. Nothing is downloaded."""

import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np

DATA_FOLDER = Path(__file__).parent / "data"


@dataclass(frozen=True)
class UKData:
    codes: list[str]
    names: list[str]
    population: np.ndarray
    commuters: np.ndarray  # residents (rows) working in each area (columns)
    boundaries: dict  # GeoJSON, with the area code in each feature's properties


def load(folder: Path = DATA_FOLDER) -> UKData:
    with np.load(folder / "uk.npz", allow_pickle=False) as file:
        codes = file["codes"].tolist()
        names = file["names"].tolist()
        population = file["population"]
        commuters = file["commuters"]
    boundaries = json.loads((folder / "boundaries.geojson").read_text(encoding="utf-8"))
    return UKData(codes, names, population, commuters, boundaries)
