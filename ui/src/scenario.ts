import type { Disease, RunResult, RunSettings, Setup } from "./api";

export interface Scenario {
  area: number;
  cases: string;
  month: number;
  preset: string;
  custom: boolean;
  disease: Disease;
}

/** A finished run, with the settings that produced it. */
export interface Run {
  scenario: Scenario;
  result: RunResult;
}

export const SCENARIO_NAMES = ["Scenario A", "Scenario B"];

export function firstScenario(setup: Setup): Scenario {
  const london = setup.areas.findIndex(({ name }) => name === "Westminster and City of London");
  return {
    area: Math.max(london, 0),
    cases: "1",
    month: 1,
    preset: "covid",
    custom: false,
    disease: setup.presets.covid,
  };
}

export function isValid({ cases }: Scenario): boolean {
  const count = Number(cases);
  return Number.isInteger(count) && count >= 1 && count <= 1000;
}

export function toRunSettings({ area, cases, month, disease }: Scenario): RunSettings {
  return {
    area,
    cases: Number(cases),
    start_month: month,
    r0: disease.r0,
    symptomless_percent: disease.symptomless_percent,
    latent_days: disease.latent_days,
    infectious_days: disease.infectious_days,
    seasonality: disease.seasonality,
  };
}

export const diseaseName = (setup: Setup, { custom, preset }: Scenario) =>
  custom ? "Custom" : setup.presets[preset].label;

export const lastDay = ({ result }: Run) => result.new_infections.length - 1;

/** The day to show for a run, which may have ended before the one beside it. */
export const dayWithin = (run: Run, day: number) => Math.min(day, lastDay(run));

export const fadedOut = ({ result }: Run) => result.finished && result.total_infected < 1000;
