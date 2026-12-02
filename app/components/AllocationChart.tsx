"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BENCHMARK } from "@/lib/finance";
import { percent } from "@/lib/format";
import type { Summary } from "@/lib/types";
import ChartTooltip from "./ChartTooltip";
import { chartTheme } from "./chartTheme";

export default function AllocationChart({ summary }: { summary: Summary }) {
  const data = [
    { bucket: "Needs", actual: summary.needsPct, target: BENCHMARK.needs },
    { bucket: "Wants", actual: summary.wantsPct, target: BENCHMARK.wants },
    { bucket: "Savings", actual: summary.savingsPct, target: BENCHMARK.savings }
  ];

  return (
    <div className="panel">
      <h2>Your split vs. 50/30/20</h2>
      <p className="panel__sub">Share of take-home income for the period</p>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} barGap={2} margin={{ top: 24, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} stroke={chartTheme.grid} />
          <XAxis dataKey="bucket" tick={chartTheme.tick} axisLine={{ stroke: chartTheme.axis }} tickLine={false} />
          <YAxis tick={chartTheme.tick} tickFormatter={v => `${v}%`} axisLine={false} tickLine={false} />
          <ReferenceLine y={0} stroke={chartTheme.axis} />
          <Tooltip cursor={chartTheme.cursor} content={<ChartTooltip formatValue={percent} />} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13 }} itemSorter="dataKey" />
          <Bar dataKey="actual" name="You" fill={chartTheme.series} radius={[4, 4, 0, 0]} maxBarSize={56}>
            <LabelList dataKey="actual" position="top" formatter={(v: unknown) => `${Number(v).toFixed(0)}%`} className="bar-label" />
          </Bar>
          <Bar dataKey="target" name="Target" fill={chartTheme.target} radius={[4, 4, 0, 0]} maxBarSize={56} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
