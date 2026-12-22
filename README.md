# UK pandemic simulator

A desktop app that shows how an outbreak could spread across the UK. Pick a disease, choose where patient zero is, and press Simulate to see infections day by day on a map and chart.

It is an illustration, not a forecast. It has not been checked against real outbreaks, and it assumes nobody is immune and nobody changes their behaviour. Do not use it for health decisions.

## Run it on a Mac

You need git and Python 3.12 or newer. Paste this into Terminal the first time:

```
git clone https://github.com/marianphillips/pandemic-simulator.git
cd pandemic-simulator
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m pandemic_simulator
```

After that, run this from the `pandemic-simulator` folder:

```
.venv/bin/python -m pandemic_simulator
```

## Privacy and cost

After setup, the app works offline. It has no accounts, tracking or AI service, it doesn't open a network port, and its window is blocked from reaching the internet. Everything it uses is free.

## More detail

- [How the model works, and its limits](docs/model.md)
- [Where the data comes from](docs/data.md)

## Changing the app

- `pandemic_simulator/` is the Python app. Run its tests with `pip install -r requirements-dev.txt`, then `pytest`.
- `ui/` is the interface, written in React and TypeScript. After changing it, run `npm ci` and `npm run build` in that folder. This updates `pandemic_simulator/web/index.html`, which is kept in the repository so that running the app doesn't need Node.
