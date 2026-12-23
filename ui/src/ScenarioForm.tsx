import { useMemo } from "react";
import type { Disease, Setup } from "./api";
import { MONTHS } from "./format";
import type { Scenario } from "./scenario";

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

interface ScenarioFormProps {
  setup: Setup;
  scenario: Scenario;
  onChange: (changes: Partial<Scenario>) => void;
}

export function ScenarioForm({ setup, scenario, onChange }: ScenarioFormProps) {
  const { area, cases, month, preset, custom, disease } = scenario;

  const choosePreset = (name: string) => {
    if (name === "custom") onChange({ custom: true });
    else onChange({ preset: name, custom: false, disease: setup.presets[name] });
  };
  const change = (changes: Partial<Disease>) =>
    onChange({ disease: { ...disease, ...changes }, custom: true });

  const byName = useMemo(
    () =>
      setup.areas
        .map(({ name }, index) => ({ name, index }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [setup],
  );

  return (
    <>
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
          <select value={area} onChange={(event) => onChange({ area: Number(event.target.value) })}>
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
            onChange={(event) => onChange({ cases: event.target.value })}
          />
        </label>
        <label className="field">
          Start month
          <select value={month} onChange={(event) => onChange({ month: Number(event.target.value) })}>
            {MONTHS.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
    </>
  );
}
