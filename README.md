# UK pandemic simulator

A desktop app that shows how an outbreak could spread across the UK. Pick a disease, choose where patient zero is, and press Simulate to see infections day by day on a map and chart.

It is an illustration, not a forecast. It has not been checked against real outbreaks, and it assumes nobody is immune and nobody changes their behaviour. Do not use it for health decisions.

## Set it up on a Mac

You need Python 3.12 or newer. It is free from [python.org](https://www.python.org/downloads/).

1. On the repository's GitHub page, choose **Code**, then **Download ZIP**. Open the ZIP in your Downloads folder to unpack it.
2. Open the Terminal app. Type `cd `, with a space after it, drag the unpacked folder into the window, and press Return.
3. Paste these two lines and press Return. They install the app's parts inside that folder only.

   ```
   python3 -m venv .venv
   .venv/bin/python -m pip install -r requirements.txt
   ```

4. Start the app:

   ```
   .venv/bin/python -m pandemic_simulator
   ```

Next time, you only need steps 2 and 4. To remove the app, delete the folder.

## Privacy and cost

After setup, the app works offline. It has no accounts, tracking or AI service, it doesn't open a network port, and its window is blocked from reaching the internet. Everything it uses is free.

## More detail

- [How the model works, and its limits](docs/model.md)
- [Where the data comes from](docs/data.md)

## Changing the app

- `pandemic_simulator/` is the Python app. Run its tests with `pip install -r requirements-dev.txt`, then `pytest`.
- `ui/` is the interface, written in React and TypeScript. After changing it, run `npm ci` and `npm run build` in that folder. This updates `pandemic_simulator/web/index.html`, which is kept in the repository so that running the app doesn't need Node.
