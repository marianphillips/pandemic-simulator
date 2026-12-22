"""The only functions the app's window can call."""

import secrets
import threading

import numpy as np

from .data import UKData
from .model import Settings, simulate
from .presets import PRESETS

SETTING_NAMES = (
    "area",
    "cases",
    "r0",
    "symptomless_percent",
    "start_month",
    "latent_days",
    "infectious_days",
    "seasonality",
)


class Api:
    # pywebview exposes public attributes to the page, so everything else is private.
    def __init__(self, data: UKData):
        self._data = data
        self._lock = threading.Lock()

    def get_setup(self) -> dict:
        return {
            "areas": [
                {"code": code, "name": name, "population": int(population)}
                for code, name, population in zip(
                    self._data.codes, self._data.names, self._data.population
                )
            ],
            "boundaries": self._data.boundaries,
            "presets": PRESETS,
        }

    def run_simulation(self, values: dict) -> dict:
        try:
            if not isinstance(values, dict) or set(values) != set(SETTING_NAMES):
                raise ValueError("settings are incomplete")
            settings = Settings(**values)
            with self._lock:
                result = simulate(
                    settings,
                    self._data.population,
                    self._data.commuters,
                    seed=secrets.randbits(32),
                )
        except ValueError as error:
            return {"error": f"Please check the settings: {error}."}

        rate = result.area_infectious / self._data.population * 100_000
        return {
            "finished": bool(result.finished),
            "new_infections": result.new_infections.tolist(),
            "infectious": result.infectious.tolist(),
            "total_infected": int(result.area_infected.sum()),
            "areas_reached": int(np.count_nonzero(result.area_infected)),
            "area_infectious": result.area_infectious.tolist(),
            "area_rate": np.round(rate, 1).tolist(),
        }
