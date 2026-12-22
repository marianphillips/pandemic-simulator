import type { FeatureCollection } from "geojson";

export interface Area {
  code: string;
  name: string;
  population: number;
}

export interface Disease {
  r0: number;
  symptomless_percent: number;
  latent_days: number;
  infectious_days: number;
  seasonality: number;
}

export interface Setup {
  areas: Area[];
  boundaries: FeatureCollection;
  presets: Record<string, Disease & { label: string }>;
}

export interface RunSettings extends Disease {
  area: number;
  cases: number;
  start_month: number;
}

export interface RunResult {
  finished: boolean;
  new_infections: number[];
  infectious: number[];
  total_infected: number;
  areas_reached: number;
  area_infectious: number[][];
  area_rate: number[][];
}

interface PythonApi {
  get_setup(): Promise<Setup>;
  run_simulation(settings: RunSettings): Promise<RunResult | { error: string }>;
}

declare global {
  interface Window {
    pywebview?: { api?: Partial<PythonApi> };
  }
}

export function connect(): Promise<PythonApi> {
  return new Promise((resolve) => {
    const check = () => {
      const api = window.pywebview?.api;
      if (!api?.get_setup || !api.run_simulation) return false;
      resolve(api as PythonApi);
      return true;
    };
    if (!check()) window.addEventListener("pywebviewready", check);
  });
}
