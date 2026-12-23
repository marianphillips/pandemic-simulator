import { useEffect, useState } from "react";
import { connect, type Setup } from "./api";
import { UKMap } from "./charts";
import { ComparedResults, Player, ScenarioKey, SingleResults } from "./Results";
import {
  dayWithin,
  firstScenario,
  isValid,
  lastDay,
  type Run,
  type Scenario,
  SCENARIO_NAMES,
  toRunSettings,
} from "./scenario";
import { ScenarioForm } from "./ScenarioForm";

const FRAME_MS = 80;

function Simulator({ setup }: { setup: Setup }) {
  const [scenarios, setScenarios] = useState(() => [firstScenario(setup)]);
  const [editing, setEditing] = useState(0);
  const [runs, setRuns] = useState<Run[]>([]);
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const comparing = scenarios.length === 2;
  const invalid = scenarios.findIndex((scenario) => !isValid(scenario));
  const end = Math.max(0, ...runs.map(lastDay));

  useEffect(() => {
    if (!playing) return;
    if (day >= end) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setDay(day + 1), FRAME_MS);
    return () => clearTimeout(timer);
  }, [playing, day, end]);

  const change = (index: number, changes: Partial<Scenario>) =>
    setScenarios((all) =>
      all.map((scenario, at) => (at === index ? { ...scenario, ...changes } : scenario)),
    );

  const compare = (on: boolean) => {
    // Scenario B starts as a copy, so that only what the user changes differs.
    setScenarios(on ? [scenarios[0], scenarios[0]] : [scenarios[0]]);
    setEditing(on ? 1 : 0);
    setRuns(on ? [] : runs.slice(0, 1));
    setDay(0);
    setPlaying(false);
    setError("");
  };

  const simulate = async () => {
    setBusy(true);
    setPlaying(false);
    setError("");
    try {
      const api = await connect();
      const finished: Run[] = [];
      for (const scenario of scenarios) {
        const result = await api.run_simulation(toRunSettings(scenario));
        if ("error" in result) {
          setError(result.error);
          return;
        }
        finished.push({ scenario, result });
      }
      setRuns(finished);
      setDay(0);
      setPlaying(true);
    } catch {
      setError("The simulation stopped unexpectedly. Please try again.");
    } finally {
      setBusy(false);
    }
  };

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

        <label className="switch">
          <input
            type="checkbox"
            checked={comparing}
            disabled={busy}
            onChange={(event) => compare(event.target.checked)}
          />
          Compare two scenarios
        </label>
        {comparing && (
          <div className="tabs" role="group" aria-label="Scenario to edit">
            {SCENARIO_NAMES.map((name, index) => (
              <button
                key={name}
                type="button"
                aria-pressed={editing === index}
                onClick={() => setEditing(index)}
              >
                <ScenarioKey index={index} />
              </button>
            ))}
          </div>
        )}

        <ScenarioForm
          key={editing}
          setup={setup}
          scenario={scenarios[editing]}
          onChange={(changes) => change(editing, changes)}
        />

        <button type="submit" className="primary" disabled={busy || invalid >= 0}>
          {busy ? "Simulating…" : comparing ? "Simulate both" : "Simulate"}
        </button>
        {comparing && invalid >= 0 && (
          <p role="alert">{SCENARIO_NAMES[invalid]} needs between 1 and 1,000 first cases.</p>
        )}
        {error && <p role="alert">{error}</p>}
        <p className="note">
          An illustration, not a forecast. It assumes nobody is immune and nobody changes their
          behaviour. Do not use it for health decisions.
        </p>
      </form>

      <main className={comparing ? "comparing" : undefined}>
        {scenarios.map((scenario, index) => {
          const run = runs[index];
          const shown = run && dayWithin(run, day);
          return (
            <section key={index} className="map-area">
              <h2>
                {comparing && <ScenarioKey index={index} />}
                Infectious people per 100,000
              </h2>
              <UKMap
                setup={setup}
                selected={scenario.area}
                onSelect={(area) => {
                  change(index, { area });
                  setEditing(index);
                }}
                infectious={run?.result.area_infectious[shown]}
                rate={run?.result.area_rate[shown]}
              />
            </section>
          );
        })}

        <section className="results">
          {runs.length > 0 ? (
            <>
              <Player
                runs={runs}
                day={day}
                playing={playing}
                onDay={setDay}
                onPlaying={setPlaying}
              />
              {comparing ? (
                <ComparedResults setup={setup} runs={runs} day={day} />
              ) : (
                <SingleResults setup={setup} runs={runs} day={day} />
              )}
            </>
          ) : (
            <p className="empty">
              {comparing
                ? "Scenario B starts as a copy of A. Change what you want to compare, then press Simulate both."
                : "Choose your settings, then press Simulate."}
            </p>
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
