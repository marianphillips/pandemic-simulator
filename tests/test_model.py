import numpy as np
import pytest

from pandemic_simulator.model import Settings, daytime_locations, seasonal_factor, simulate

POPULATION = np.array([500_000, 300_000, 200_000])
COMMUTERS = np.array([[0, 20_000, 0], [30_000, 0, 5_000], [0, 10_000, 0]])


def run(seed=1, commuters=COMMUTERS, **changes):
    values = {"area": 0, "cases": 50, "seasonality": 0} | changes
    return simulate(Settings(**values), POPULATION, commuters, seed=seed)


def test_nobody_is_lost_or_created():
    result = run()
    total = result.susceptible + result.exposed + result.infectious + result.recovered
    assert (total == POPULATION.sum()).all()
    assert (result.area_infectious >= 0).all()
    assert (result.area_infectious.sum(axis=1) == result.infectious).all()
    assert result.area_infected.sum() == result.recovered[-1]


def test_same_seed_gives_same_run():
    assert (run(seed=7).new_infections == run(seed=7).new_infections).all()
    assert run(seed=7).new_infections.tolist() != run(seed=8).new_infections.tolist()


@pytest.mark.parametrize("r0, expected", [(1.5, 0.583), (3.0, 0.940)])
def test_final_size_matches_theory(r0, expected):
    # The standard equation z = 1 - exp(-R0 * z) gives the expected share infected.
    result = run(r0=r0, cases=500)
    assert result.finished
    assert result.area_infected.sum() / POPULATION.sum() == pytest.approx(expected, abs=0.02)


def test_outbreak_fades_when_r0_is_below_one():
    result = run(r0=0.5)
    assert result.finished
    assert result.area_infected.sum() < 500


def test_symptomless_spread_reaches_other_areas_sooner():
    def first_day_elsewhere(percent):
        days = []
        for seed in range(30):
            result = run(seed=seed, symptomless_percent=percent)
            days.append(np.argmax(result.area_infectious[:, 2] > 0))
        return np.mean(days)

    assert first_day_elsewhere(80) < first_day_elsewhere(0)


def test_commuters_stay_within_the_population():
    location = daytime_locations(np.array([100, 1000]), np.array([[5, 400], [10, 0]]))
    assert location.sum(axis=1) == pytest.approx([1, 1])
    assert (location >= 0).all()
    assert location[1, 0] == pytest.approx(0.01)


def test_season_peaks_in_january():
    assert seasonal_factor(15, 1, 0.1) == pytest.approx(1.1)
    assert seasonal_factor(15, 7, 0.1) < 0.91


@pytest.mark.parametrize(
    "changes",
    [
        {"r0": float("nan")},
        {"r0": 19},
        {"r0": "3"},
        {"cases": 0},
        {"cases": 1.5},
        {"area": 3},
        {"area": -1},
        {"start_month": 13},
        {"infectious_days": 0},
    ],
)
def test_bad_settings_are_rejected(changes):
    with pytest.raises(ValueError):
        run(**changes)
