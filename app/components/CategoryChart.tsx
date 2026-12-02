"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, moneyWhole } from "@/lib/format";
import ChartTooltip from "./ChartTooltip";
import { chartTheme } from "./chartTheme";

export default function CategoryChart({ data }: { data: { category: string; amount: number }[] }) {
  return (
    <div className="panel">
      <h2>Spending by category</h2>
      <p className="panel__sub">Needs and wants, excluding transfers</p>
      {data.length === 0 ? (
        <p className="empty">No spending in this period.</p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid horizontal={false} stroke={chartTheme.grid} />
            <XAxis type="number" tick={chartTheme.tick} tickFormatter={moneyWhole} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="category" width={140} tick={chartTheme.tick} axisLine={false} tickLine={false} />
            <Tooltip cursor={chartTheme.cursor} content={<ChartTooltip formatValue={money} />} />
            <Bar dataKey="amount" name="Spent" fill={chartTheme.series} radius={[0, 4, 4, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
