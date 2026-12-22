"""Starting values for each outbreak type.

R0 values follow published reviews. Durations are simplified so that the
average gap between one infection and the next is realistic. See
docs/model.md for the sources and for which values are assumptions.
"""

PRESETS = {
    "covid": {
        "label": "Covid-like",
        "r0": 3.0,
        "symptomless_percent": 35,
        "latent_days": 2.5,
        "infectious_days": 2.5,
        "seasonality": 0.1,
    },
    "flu": {
        "label": "Flu-like",
        "r0": 1.5,
        "symptomless_percent": 16,
        "latent_days": 1.4,
        "infectious_days": 1.4,
        "seasonality": 0.15,
    },
    "measles": {
        "label": "Measles-like",
        "r0": 15.0,
        "symptomless_percent": 5,
        "latent_days": 10,
        "infectious_days": 8,
        "seasonality": 0.1,
    },
}
