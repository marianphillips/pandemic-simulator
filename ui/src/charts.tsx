import { LineChart, MapChart } from "echarts/charts";
import {
  GeoComponent,
  GridComponent,
  MarkLineComponent,
  MarkPointComponent,
  TooltipComponent,
  VisualMapComponent,
} from "echarts/components";
import * as echarts from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { useEffect, useRef } from "react";
import type { Setup } from "./api";
import { dayLabel, whole } from "./format";

echarts.use([
  LineChart,
  MapChart,
  GeoComponent,
  GridComponent,
  MarkLineComponent,
  MarkPointComponent,
  TooltipComponent,
  VisualMapComponent,
  CanvasRenderer,
]);

const INK = "#191919";
const MUTED = "#666666";
export const SCENARIO_COLORS = ["#257de0", "#f47230"];
const SELECTED = "#e24d8b";
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

const BANDS = [
  { value: 0, label: "None", color: "#efefef" },
  { gt: 0, lte: 10, label: "Up to 10", color: "#cce3fd" },
  { gt: 10, lte: 100, label: "10 to 100", color: "#84b9f3" },
  { gt: 100, lte: 1000, label: "100 to 1,000", color: "#338ced" },
  { gt: 1000, lte: 5000, label: "1,000 to 5,000", color: "#1b64be" },
  { gt: 5000, label: "Over 5,000", color: "#0e3d7e" },
];

function useChart() {
  const holder = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  useEffect(() => {
    const made = echarts.init(holder.current!);
    chart.current = made;
    const observer = new ResizeObserver(() => made.resize());
    observer.observe(holder.current!);
    return () => {
      observer.disconnect();
      made.dispose();
    };
  }, []);
  return { holder, chart };
}

interface MapProps {
  setup: Setup;
  selected: number;
  onSelect: (area: number) => void;
  infectious?: number[];
  rate?: number[];
}

export function UKMap({ setup, selected, onSelect, infectious, rate }: MapProps) {
  const { holder, chart } = useChart();
  const latest = useRef({ onSelect, infectious });
  latest.current = { onSelect, infectious };

  useEffect(() => {
    const { areas, boundaries } = setup;
    const position = new Map(areas.map((area, index) => [area.code, index]));
    echarts.registerMap("uk", boundaries as never);
    chart.current!.setOption({
      textStyle: { fontFamily: FONT },
      tooltip: {
        renderMode: "richText",
        formatter: (item: { name: string }) => {
          const index = position.get(item.name);
          if (index === undefined) return "";
          const area = areas[index];
          const count = latest.current.infectious?.[index];
          const people = `${area.name}\nPopulation ${whole(area.population)}`;
          return count === undefined ? people : `${people}\nInfectious now ${whole(count)}`;
        },
      },
      visualMap: {
        type: "piecewise",
        pieces: BANDS,
        left: 16,
        top: 64,
        itemGap: 6,
        itemWidth: 16,
        itemHeight: 12,
        selectedMode: false,
        textStyle: { color: MUTED },
        showLabel: true,
      },
      series: [
        {
          type: "map",
          map: "uk",
          nameProperty: "code",
          // Degrees of longitude are narrower than latitude this far north.
          aspectScale: 0.57,
          roam: true,
          scaleLimit: { min: 1, max: 30 },
          top: 12,
          bottom: 12,
          selectedMode: "single",
          itemStyle: { borderColor: "#ffffff", borderWidth: 0.5 },
          label: { show: false },
          emphasis: {
            label: { show: false },
            itemStyle: { areaColor: "inherit", borderColor: INK, borderWidth: 1.5 },
          },
          select: {
            label: { show: false },
            itemStyle: { areaColor: "inherit", borderColor: SELECTED, borderWidth: 2.5 },
          },
        },
      ],
    });
    const click = (event: { name?: string }) => {
      const index = position.get(event.name ?? "");
      if (index !== undefined) latest.current.onSelect(index);
    };
    const made = chart.current!;
    made.on("click", click);
    return () => {
      made.off("click", click);
    };
  }, [setup, chart]);

  useEffect(() => {
    chart.current!.setOption({
      series: [
        {
          selectedMap: { [setup.areas[selected].code]: true },
          data: setup.areas.map((area, index) => ({ name: area.code, value: rate?.[index] ?? 0 })),
        },
      ],
    });
  }, [setup, selected, rate, chart]);

  return (
    <div
      ref={holder}
      className="map"
      role="img"
      aria-label="Map of the UK. Use the patient zero list to choose an area without the map."
    />
  );
}

export interface Series {
  name: string;
  color: string;
  values: number[];
  startMonth: number;
}

export function InfectionsChart({ series, day }: { series: Series[]; day: number }) {
  const { holder, chart } = useChart();

  useEffect(() => {
    const longest = Math.max(...series.map(({ values }) => values.length));
    chart.current!.setOption({
      animation: false,
      textStyle: { fontFamily: FONT },
      grid: { left: 64, right: 24, top: 16, bottom: 28 },
      tooltip: {
        trigger: "axis",
        renderMode: "richText",
        formatter: (items: { dataIndex: number }[]) => {
          const index = items[0].dataIndex;
          if (series.length === 1) {
            const { values, startMonth } = series[0];
            return `${dayLabel(index, startMonth)}\n${whole(values[index])} new infections`;
          }
          const lines = series.map(({ name, values }) => `${name}: ${whole(values[index] ?? 0)}`);
          return [`Day ${index}, new infections`, ...lines].join("\n");
        },
      },
      xAxis: {
        type: "category",
        data: Array.from({ length: longest }, (_, index) => index),
        boundaryGap: false,
        axisLine: { lineStyle: { color: "#c8c8c8" } },
        axisTick: { show: false },
        axisLabel: { color: MUTED, formatter: "Day {value}", hideOverlap: true },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        splitNumber: 3,
        splitLine: { lineStyle: { color: "#ececec" } },
        axisLabel: { color: MUTED, formatter: whole },
      },
      series: series.map(({ name, color, values }) => ({
        type: "line",
        name,
        data: values,
        showSymbol: false,
        lineStyle: { width: 2, color },
        itemStyle: { color },
        areaStyle: { color, opacity: series.length === 1 ? 0.1 : 0 },
      })),
    });
  }, [series, chart]);

  useEffect(() => {
    chart.current!.setOption({
      series: [
        {
          markLine: {
            silent: true,
            symbol: "none",
            label: { show: false },
            lineStyle: { color: MUTED, type: "solid", width: 1 },
            data: [{ xAxis: day }],
          },
        },
      ],
    });
  }, [day, series, chart]);

  return (
    <div ref={holder} className="infections" role="img" aria-label="Chart of new infections each day" />
  );
}
