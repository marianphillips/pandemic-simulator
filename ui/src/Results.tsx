import { useMemo } from "react";
import type { Setup } from "./api";
import { InfectionsChart, SCENARIO_COLORS } from "./charts";
import { dayLabel, MONTHS, whole } from "./format";
import { dayWithin, diseaseName, fadedOut, lastDay, type Run, SCENARIO_NAMES } from "./scenario";

interface ResultsProps {
  setup: Setup;
  runs: Run[];
  day: number;
}

function useSeries(runs: Run[]) {
  return useMemo(
    () =>
      runs.map(({ scenario, result }, index) => ({
        name: SCENARIO_NAMES[index],
        color: SCENARIO_COLORS[index],
        values: result.new_infections,
        startMonth: scenario.month,
      })),
    [runs],
  );
}

const populationOf = (setup: Setup) =>
  setup.areas.reduce((sum, { population }) => sum + population, 0);

const share = (count: number, population: number) => `${((count / population) * 100).toFixed(1)}%`;

interface PlayerProps {
  runs: Run[];
  day: number;
  playing: boolean;
  onDay: (day: number) => void;
  onPlaying: (playing: boolean) => void;
}

export function Player({ runs, day, playing, onDay, onPlaying }: PlayerProps) {
  const end = Math.max(...runs.map(lastDay));
  const months = new Set(runs.map(({ scenario }) => scenario.month));
  return (
    <div className="player">
      <button
        type="button"
        onClick={() => {
          if (day >= end) onDay(0);
          onPlaying(!playing);
        }}
      >
        {playing ? "Pause" : "Play"}
      </button>
      <input
        type="range"
        aria-label="Day"
        min={0}
        max={end}
        value={day}
        onChange={(event) => {
          onPlaying(false);
          onDay(Number(event.target.value));
        }}
      />
      <output>{months.size === 1 ? dayLabel(day, runs[0].scenario.month) : `Day ${day}`}</output>
    </div>
  );
}

export function SingleResults({ setup, runs, day }: ResultsProps) {
  const series = useSeries(runs);
  const [run] = runs;
  const { result } = run;
  const worst = useMemo(
    () =>
      setup.areas
        .map(({ name }, index) => ({
          name,
          count: result.area_infectious[day][index],
          rate: result.area_rate[day][index],
        }))
        .filter((row) => row.count > 0)
        .sort((a, b) => b.rate - a.rate)
        .slice(0, 20),
    [setup, result, day],
  );

  return (
    <>
      <dl>
        <div>
          <dt>Infectious on this day</dt>
          <dd>{whole(result.infectious[day])}</dd>
        </div>
        <div>
          <dt>Infected by the end</dt>
          <dd>
            {whole(result.total_infected)}{" "}
            <small>{share(result.total_infected, populationOf(setup))} of the UK</small>
          </dd>
        </div>
        <div>
          <dt>Areas reached</dt>
          <dd>
            {result.areas_reached} <small>of {setup.areas.length}</small>
          </dd>
        </div>
      </dl>
      {fadedOut(run) && (
        <p className="faded">
          This outbreak died out by chance before it took hold. Real ones often do. Press Simulate
          again for a different run.
        </p>
      )}
      {!result.finished && (
        <p className="faded">The outbreak was still going when the run ended at two years.</p>
      )}
      <h2>New infections each day</h2>
      <InfectionsChart series={series} day={day} />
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
  );
}

export function ScenarioKey({ index }: { index: number }) {
  return (
    <span className="key">
      <span style={{ background: SCENARIO_COLORS[index] }} />
      {SCENARIO_NAMES[index]}
    </span>
  );
}

export function ComparedResults({ setup, runs, day }: ResultsProps) {
  const series = useSeries(runs);
  const population = populationOf(setup);
  const rows = useMemo(
    () =>
      [
        ["Disease", (run) => `${diseaseName(setup, run.scenario)}, R0 ${run.scenario.disease.r0}`],
        ["Patient zero", ({ scenario }) => setup.areas[scenario.area].name],
        [
          "Start",
          ({ scenario }) =>
            `${MONTHS[scenario.month - 1]}, ${whole(Number(scenario.cases))} ${scenario.cases === "1" ? "case" : "cases"}`,
        ],
        [
          "Infected by the end",
          ({ result }) =>
            `${whole(result.total_infected)} (${share(result.total_infected, population)})`,
        ],
        [
          "Most infectious at once",
          ({ result }) => {
            const most = Math.max(...result.infectious);
            return `${whole(most)} on day ${result.infectious.indexOf(most)}`;
          },
        ],
        ["Areas reached", ({ result }) => `${result.areas_reached} of ${setup.areas.length}`],
        [
          "Lasted",
          (run) => (run.result.finished ? `${lastDay(run)} days` : "Still going after two years"),
        ],
      ] as [string, (run: Run) => string][],
    [setup, population],
  );

  return (
    <div className="compared">
      <div>
        <table>
          <thead>
            <tr>
              <th />
              {runs.map((_, index) => (
                <th key={index} scope="col">
                  <ScenarioKey index={index} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {runs.map((run, index) => (
                  <td key={index}>{value(run)}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">Infectious on this day</th>
              {runs.map((run, index) => (
                <td key={index}>{whole(run.result.infectious[dayWithin(run, day)])}</td>
              ))}
            </tr>
          </tbody>
        </table>
        <p className="note">
          Chance affects every run, so small differences may not mean anything. Press Simulate again
          to see how much the results move.
        </p>
      </div>
      <div>
        <h2>New infections each day</h2>
        <InfectionsChart series={series} day={day} />
        {runs.map(
          (run, index) =>
            fadedOut(run) && (
              <p key={index} className="faded">
                {SCENARIO_NAMES[index]} died out by chance before it took hold. Raise its first cases
                or press Simulate again for a fairer comparison.
              </p>
            ),
        )}
      </div>
    </div>
  );
}
