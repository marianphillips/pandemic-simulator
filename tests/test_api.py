import json

import numpy as np
import pytest

from pandemic_simulator.api import Api
from pandemic_simulator.data import UKData
from pandemic_simulator.presets import PRESETS


@pytest.fixture
def api():
    return Api(
        UKData(
            codes=["A", "B"],
            names=["Area A", "Area B"],
            population=np.array([10_000, 5_000]),
            commuters=np.array([[0, 500], [800, 0]]),
            boundaries={"type": "FeatureCollection", "features": []},
        )
    )


def settings(preset="covid", **changes):
    values = {k: v for k, v in PRESETS[preset].items() if k != "label"}
    return values | {"area": 0, "cases": 20, "start_month": 1} | changes


@pytest.mark.parametrize("preset", PRESETS)
def test_every_preset_runs_and_can_be_sent_to_the_page(api, preset):
    result = json.loads(json.dumps(api.run_simulation(settings(preset))))
    assert "error" not in result
    assert len(result["area_rate"]) == len(result["new_infections"])
    assert result["total_infected"] >= 20


def test_setup_can_be_sent_to_the_page(api):
    assert json.loads(json.dumps(api.get_setup()))["areas"][1]["name"] == "Area B"


@pytest.mark.parametrize("values", [None, {}, {"area": 0}, settings(extra=1), settings(r0=99)])
def test_bad_input_gives_a_message(api, values):
    assert api.run_simulation(values)["error"].startswith("Please check")
