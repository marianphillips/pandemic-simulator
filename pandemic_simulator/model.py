"""Stochastic SEIR model of an outbreak spreading between UK local authorities.

Everyone starts susceptible, then can become exposed, infectious and finally
recovered. Each step is one day. See docs/model.md for the reasoning.
"""

from dataclasses import dataclass

import numpy as np

MAX_DAYS = 730
# Share of each person's contacts that happen where they work, not where they live.
DAYTIME_SHARE = 0.5
# Share of contacts made on occasional trips to anywhere in the UK.
OCCASIONAL_TRAVEL = 0.005
# Transmission peaks in mid-January.
SEASONAL_PEAK_DAY = 15
MONTH_START_DAY = (0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)


@dataclass(frozen=True)
class Settings:
    area: int
    cases: int = 1
    r0: float = 3.0
    symptomless_percent: float = 35
    start_month: int = 1
    latent_days: float = 2.5
    infectious_days: float = 2.5
    seasonality: float = 0.1

    def __post_init__(self):
        limits = {
            "cases": (1, 1000),
            "r0": (0.5, 18),
            "symptomless_percent": (0, 80),
            "start_month": (1, 12),
            "latent_days": (1, 30),
            "infectious_days": (1, 30),
            "seasonality": (0, 0.5),
        }
        for name in ("area", "cases", "start_month"):
            if type(getattr(self, name)) is not int:
                raise ValueError(f"{name} must be a whole number")
        for name, (low, high) in limits.items():
            value = getattr(self, name)
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                raise ValueError(f"{name} must be a number")
            # Written this way round so that NaN is rejected too.
            if not low <= value <= high:
                raise ValueError(f"{name} must be between {low} and {high}")


@dataclass(frozen=True)
class Result:
    """Daily counts, with day 0 as the starting position."""

    susceptible: np.ndarray  # UK total for each day
    exposed: np.ndarray
    infectious: np.ndarray
    recovered: np.ndarray
    new_infections: np.ndarray
    area_infectious: np.ndarray  # one row per day, one column per area
    area_infected: np.ndarray  # total ever infected in each area

    @property
    def days(self) -> int:
        return len(self.infectious) - 1

    @property
    def finished(self) -> bool:
        return self.exposed[-1] + self.infectious[-1] == 0


def seasonal_factor(day: int, start_month: int, strength: float) -> float:
    day_of_year = MONTH_START_DAY[start_month - 1] + day
    angle = 2 * np.pi * (day_of_year - SEASONAL_PEAK_DAY) / 365
    return 1 + strength * np.cos(angle)


def daytime_locations(population: np.ndarray, commuters: np.ndarray) -> np.ndarray:
    """Share of each area's residents (rows) who spend the day in each area (columns)."""
    share = commuters / population[:, None]
    np.fill_diagonal(share, 0)
    leaving = share.sum(axis=1)
    # Commuting counts are older than the populations, so guard against a small
    # area appearing to send out more people than live there.
    share *= np.minimum(1, 0.9 / np.maximum(leaving, 1e-12))[:, None]
    np.fill_diagonal(share, 1 - share.sum(axis=1))
    return share


def simulate(
    settings: Settings,
    population: np.ndarray,
    commuters: np.ndarray,
    seed: int | None = None,
    max_days: int = MAX_DAYS,
) -> Result:
    population = np.asarray(population, dtype=np.int64)
    if not 0 <= settings.area < len(population):
        raise ValueError("area is not on the map")
    if settings.cases > population[settings.area]:
        raise ValueError("more cases than people in that area")

    rng = np.random.default_rng(seed)
    location = daytime_locations(population, np.asarray(commuters, dtype=float))
    daytime_population = population @ location
    symptomless = settings.symptomless_percent / 100
    become_infectious = 1 / settings.latent_days
    recover = 1 / settings.infectious_days
    transmission = settings.r0 * recover

    susceptible = population.copy()
    exposed = np.zeros_like(population)
    with_symptoms = np.zeros_like(population)
    without_symptoms = np.zeros_like(population)
    recovered = np.zeros_like(population)

    start_without = rng.binomial(settings.cases, symptomless)
    susceptible[settings.area] -= settings.cases
    without_symptoms[settings.area] = start_without
    with_symptoms[settings.area] = settings.cases - start_without

    totals = [(susceptible.sum(), 0, settings.cases, 0, 0)]
    area_infectious = [with_symptoms + without_symptoms]

    for day in range(max_days):
        infectious = with_symptoms + without_symptoms
        if exposed.sum() + infectious.sum() == 0:
            break

        # People with symptoms stay in their home area; the rest still commute.
        at_home = infectious / population
        by_day = (without_symptoms @ location + with_symptoms) / daytime_population
        local = (1 - DAYTIME_SHARE) * at_home + DAYTIME_SHARE * (location @ by_day)
        anywhere = without_symptoms.sum() / population.sum()
        exposure = (1 - OCCASIONAL_TRAVEL) * local + OCCASIONAL_TRAVEL * anywhere
        season = seasonal_factor(day, settings.start_month, settings.seasonality)
        risk = 1 - np.exp(-transmission * season * exposure)

        newly_exposed = rng.binomial(susceptible, risk)
        newly_infectious = rng.binomial(exposed, become_infectious)
        newly_without = rng.binomial(newly_infectious, symptomless)
        recovered_with = rng.binomial(with_symptoms, recover)
        recovered_without = rng.binomial(without_symptoms, recover)

        susceptible = susceptible - newly_exposed
        exposed = exposed + newly_exposed - newly_infectious
        with_symptoms = with_symptoms + newly_infectious - newly_without - recovered_with
        without_symptoms = without_symptoms + newly_without - recovered_without
        recovered = recovered + recovered_with + recovered_without

        infectious = with_symptoms + without_symptoms
        totals.append(
            (
                susceptible.sum(),
                exposed.sum(),
                infectious.sum(),
                recovered.sum(),
                newly_exposed.sum(),
            )
        )
        area_infectious.append(infectious)

    columns = np.array(totals, dtype=np.int64).T
    return Result(*columns, np.array(area_infectious), population - susceptible)
