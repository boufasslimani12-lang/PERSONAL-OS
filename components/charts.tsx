"use client";
// Chart primitives. Rules: categorical hues in fixed order (--series-N), one y-axis, recessive grid,
// rounded 4px bar ends, 2px lines, tooltip on every chart, legend for ≥ 2 series.
// The Recharts library (~130 KB) is code-split: it loads after the page is interactive, inside a box of the
// chart's final height, so nothing shifts. Charts can't render on the server anyway (they measure the browser width).
import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import { SERIES } from "./chart-series";
import type * as Impl from "./charts-recharts";

export { SERIES };
export type { SeriesDef, ValueFormat } from "./charts-recharts";

const LazyBar = dynamic(() => import("./charts-recharts").then((m) => m.BarSeriesChart), { ssr: false });
const LazyLine = dynamic(() => import("./charts-recharts").then((m) => m.LineSeriesChart), { ssr: false });

export function BarSeriesChart(props: ComponentProps<typeof Impl.BarSeriesChart>) {
  return <div style={{ height: props.height ?? 220 }}><LazyBar {...props} /></div>;
}
export function LineSeriesChart(props: ComponentProps<typeof Impl.LineSeriesChart>) {
  return <div style={{ height: props.height ?? 220 }}><LazyLine {...props} /></div>;
}

/** Horizontal labelled bars — used instead of pies for share-of-total breakdowns. */
export function BreakdownBars({ items, format }: { items: { label: string; value: number; color?: string; hint?: string }[]; format?: (v: number) => string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5">
      {items.map((it, idx) => (
        <li key={it.label + idx} className="text-xs">
          <div className="mb-1 flex justify-between gap-2">
            <span className="flex items-center gap-1.5 truncate"><span className="size-2 shrink-0 rounded-full" style={{ background: it.color ?? SERIES[0] }} />{it.label}</span>
            <span className="tabular-nums text-muted-foreground">{format ? format(it.value) : it.value}{it.hint ? ` · ${it.hint}` : ""}</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted" title={`${it.label}: ${format ? format(it.value) : it.value}`}>
            <div className="h-full rounded-full" style={{ width: `${(it.value / max) * 100}%`, background: it.color ?? SERIES[0] }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
