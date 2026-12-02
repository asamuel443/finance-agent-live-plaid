"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, moneyWhole, shortDate } from "@/lib/format";
import ChartTooltip from "./ChartTooltip";
import { chartTheme } from "./chartTheme";

interface Props {
  data: { date: string; amount: number }[];
  bucket: "day" | "week";
}

export default function TrendChart({ data, bucket }: Props) {
  const formatLabel = (date: string) => (bucket === "week" ? `Week of ${shortDate(date)}` : shortDate(date));

  return (
    <div className="panel">
      <h2>Spending over time</h2>
      <p className="panel__sub">Needs and wants per {bucket}</p>
      {data.length < 4 ? (
        <p className="empty">Pick a period of 7 days or more to see a trend.</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
            <CartesianGrid vertical={false} stroke={chartTheme.grid} />
            <XAxis dataKey="date" tick={chartTheme.tick} tickFormatter={shortDate} minTickGap={32} axisLine={{ stroke: chartTheme.axis }} tickLine={false} />
            <YAxis tick={chartTheme.tick} tickFormatter={moneyWhole} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ stroke: chartTheme.axis }} content={<ChartTooltip formatValue={money} formatLabel={formatLabel} />} />
            <Area
              type="monotone"
              dataKey="amount"
              name="Spent"
              stroke={chartTheme.series}
              strokeWidth={2}
              fill={chartTheme.series}
              fillOpacity={0.12}
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
