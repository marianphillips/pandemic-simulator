import numpy as np
import pytest

from pandemic_simulator.data import load
from pandemic_simulator.model import Settings, simulate


@pytest.fixture(scope="module")
def uk():
    return load()


def test_every_area_has_people_commuters_and_a_shape(uk):
    size = len(uk.codes)
    shapes = [feature["properties"]["code"] for feature in uk.boundaries["features"]]
    assert shapes == uk.codes
    assert len(set(uk.names)) == size
    assert uk.commuters.shape == (size, size)
    assert (uk.population > 0).all()
    assert (uk.commuters.sum(axis=1) > 0).all()


def test_population_matches_the_published_uk_total(uk):
    # ONS mid-2025 estimate, published rounded to the nearest hundred.
    assert uk.population.sum() == pytest.approx(69_483_900, abs=100)


def test_all_four_nations_are_included(uk):
    assert {code[0] for code in uk.codes} == {"E", "W", "S", "N"}


def test_large_outbreak_reaches_nearly_everywhere(uk):
    london = uk.names.index("Westminster and City of London")
    result = simulate(Settings(area=london, cases=100), uk.population, uk.commuters, seed=1)
    assert result.finished
    assert np.count_nonzero(result.area_infected) == len(uk.codes)
    assert 0.90 < result.area_infected.sum() / uk.population.sum() < 0.97
