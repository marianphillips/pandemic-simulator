import { useEffect, useMemo, useState } from "react";
import { connect, type Disease, type RunResult, type Setup } from "./api";
import { InfectionsChart, UKMap } from "./charts";
import { dayLabel, MONTHS, whole } from "./format";

const FRAME_MS = 80;

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  help?: string;
  onChange: (value: number) => void;
}

function Slider({ label, value, unit = "", help, onChange, ...range }: SliderProps) {
  return (
    <label className="field">
      <span className="field-top">
        {label}
        <output>
          {value}
          {unit}
        </output>
      </span>
      <input
        type="range"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        {...range}
      />
      {help && <small>{help}</small>}
    </label>
  );
}

function Simulator({ setup }: { setup: Setup }) {
  const london = setup.areas.findIndex((area) => area.name === "Westminster and City of London");
  const [area, setArea] = useState(Math.max(london, 0));
  const [cases, setCases] = useState("1");
  const [month, setMonth] = useState(1);
  const [preset, setPreset] = useState("covid");
  const [custom, setCustom] = useState(false);
  const [disease, setDisease] = useState<Disease>(setup.presets.covid);
  const [run, setRun] = useState<{ result: RunResult; month: number }>();
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const result = run?.result;
  const lastDay = result ? result.new_infections.length - 1 : 0;
  const caseCount = Number(cases);
  const casesValid = Number.isInteger(caseCount) && caseCount >= 1 && caseCount <= 1000;

  useEffect(() => {
    if (!playing) return;
    if (day >= lastDay) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setDay(day + 1), FRAME_MS);
    return () => clearTimeout(timer);
  }, [playing, day, lastDay]);

  const choosePreset = (name: string) => {
    if (name === "custom") {
      setCustom(true);
      return;
    }
    setPreset(name);
    setCustom(false);
    setDisease(setup.presets[name]);
  };

  const change = (changes: Partial<Disease>) => {
    setDisease({ ...disease, ...changes });
    setCustom(true);
  };

  const simulate = async () => {
    setBusy(true);
    setPlaying(false);
    setError("");
    try {
      const api = await connect();
      const answer = await api.run_simulation({
        area,
        cases: caseCount,
        start_month: month,
        r0: disease.r0,
        symptomless_percent: disease.symptomless_percent,
        latent_days: disease.latent_days,
        infectious_days: disease.infectious_days,
        seasonality: disease.seasonality,
      });
      if ("error" in answer) {
        setError(answer.error);
      } else {
        setRun({ result: answer, month });
        setDay(0);
        setPlaying(true);
      }
    } catch {
      setError("The simulation stopped unexpectedly. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const byName = useMemo(
    () =>
      setup.areas
        .map(({ name }, index) => ({ name, index }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [setup],
  );
  const worst = useMemo(() => {
    if (!result) return [];
    return setup.areas
      .map(({ name }, index) => ({
        name,
        count: result.area_infectious[day][index],
        rate: result.area_rate[day][index],
      }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 20);
  }, [setup, result, day]);

  const population = useMemo(
    () => setup.areas.reduce((sum, { population }) => sum + population, 0),
    [setup],
  );
  const fadedOut = result?.finished && result.total_infected < 1000;

  return (
    <div className="app">
      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault();
          void simulate();
        }}
      >
        <h1>UK pandemic simulator</h1>

        <fieldset>
          <legend>Outbreak</legend>
          <label className="field">
            Virus or disease
            <select
              value={custom ? "custom" : preset}
              onChange={(event) => choosePreset(event.target.value)}
            >
              {Object.entries(setup.presets).map(([key, { label }]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
              <option value="custom">Custom</option>
            </select>
          </label>
          {custom && (
            <button type="button" className="link" onClick={() => choosePreset(preset)}>
              Reset to {setup.presets[preset].label}
            </button>
          )}
          <Slider
            label="Contagiousness (R0)"
            value={disease.r0}
            min={0.5}
            max={18}
            step={0.1}
            help="Average number of people one case infects when nobody is immune."
            onChange={(r0) => change({ r0 })}
          />
          <Slider
            label="Cases without symptoms"
            value={disease.symptomless_percent}
            min={0}
            max={80}
            step={1}
            unit="%"
            help="These people keep travelling, so they carry it further."
            onChange={(symptomless_percent) => change({ symptomless_percent })}
          />
          {custom && (
            <>
              <Slider
                label="Days before infectious"
                value={disease.latent_days}
                min={1}
                max={20}
                step={0.1}
                onChange={(latent_days) => change({ latent_days })}
              />
              <Slider
                label="Days infectious"
                value={disease.infectious_days}
                min={1}
                max={20}
                step={0.1}
                onChange={(infectious_days) => change({ infectious_days })}
              />
            </>
          )}
        </fieldset>

        <fieldset>
          <legend>Patient zero</legend>
          <label className="field">
            Location
            <select value={area} onChange={(event) => setArea(Number(event.target.value))}>
              {byName.map(({ name, index }) => (
                <option key={index} value={index}>
                  {name}
                </option>
              ))}
            </select>
            <small>Or click an area on the map.</small>
          </label>
          <label className="field">
            First cases
            <input
              type="number"
              min={1}
              max={1000}
              step={1}
              required
              value={cases}
              onChange={(event) => setCases(event.target.value)}
            />
          </label>
          <label className="field">
            Start month
            <select value={month} onChange={(event) => setMonth(Number(event.target.value))}>
              {MONTHS.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </fieldset>

        <button type="submit" className="primary" disabled={busy || !casesValid}>
          {busy ? "Simulating…" : "Simulate"}
        </button>
        {error && <p role="alert">{error}</p>}
        <p className="note">
          An illustration, not a forecast. It assumes nobody is immune and nobody changes their
          behaviour. Do not use it for health decisions.
        </p>
      </form>

      <main>
        <section className="map-area">
          <h2>Infectious people per 100,000</h2>
          <UKMap
            setup={setup}
            selected={area}
            onSelect={setArea}
            infectious={result?.area_infectious[day]}
            rate={result?.area_rate[day]}
          />
        </section>

        <section className="results">
          {run && result ? (
            <>
              <div className="player">
                <button
                  type="button"
                  onClick={() => {
                    if (day >= lastDay) setDay(0);
                    setPlaying(!playing);
                  }}
                >
                  {playing ? "Pause" : "Play"}
                </button>
                <input
                  type="range"
                  aria-label="Day"
                  min={0}
                  max={lastDay}
                  value={day}
                  onChange={(event) => {
                    setPlaying(false);
                    setDay(Number(event.target.value));
                  }}
                />
                <output>{dayLabel(day, run.month)}</output>
              </div>
              <dl>
                <div>
                  <dt>Infectious on this day</dt>
                  <dd>{whole(result.infectious[day])}</dd>
                </div>
                <div>
                  <dt>Infected by the end</dt>
                  <dd>
                    {whole(result.total_infected)}{" "}
                    <small>{((result.total_infected / population) * 100).toFixed(1)}% of the UK</small>
                  </dd>
                </div>
                <div>
                  <dt>Areas reached</dt>
                  <dd>
                    {result.areas_reached} <small>of {setup.areas.length}</small>
                  </dd>
                </div>
              </dl>
              {fadedOut && (
                <p className="faded">
                  This outbreak died out by chance before it took hold. Real ones often do. Press
                  Simulate again for a different run.
                </p>
              )}
              {!result.finished && (
                <p className="faded">The outbreak was still going when the run ended at two years.</p>
              )}
              <h2>New infections each day</h2>
              <InfectionsChart values={result.new_infections} day={day} startMonth={run.month} />
              <details>
                <summary>Worst-hit areas on this day</summary>
                <table>
                  <thead>
                    <tr>
                      <th>Area</th>
                      <th>Infectious</th>
                      <th>Per 100,000</th>
                    </tr>
                  </thead>
                  <tbody>
                    {worst.map((row) => (
                      <tr key={row.name}>
                        <td>{row.name}</td>
                        <td>{whole(row.count)}</td>
                        <td>{whole(Math.round(row.rate))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          ) : (
            <p className="empty">Choose your settings, then press Simulate.</p>
          )}
        </section>
      </main>
      <footer>
        Source: Office for National Statistics licensed under the Open Government Licence v.3.0.
        Contains OS data © Crown copyright and database right 2025.
      </footer>
    </div>
  );
}

export function App() {
  const [setup, setSetup] = useState<Setup>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    connect()
      .then((api) => api.get_setup())
      .then(setSetup)
      .catch(() => setFailed(true));
  }, []);
  if (failed) return <p className="empty">The app could not load its data. Please reopen it.</p>;
  return setup ? <Simulator setup={setup} /> : <p className="empty">Loading…</p>;
}
