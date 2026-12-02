// Recharts takes colors as SVG attributes, so these point at the CSS tokens in globals.css
// and follow light/dark mode automatically.
export const chartTheme = {
  series: "var(--series-1)",
  target: "var(--series-target)",
  grid: "var(--grid)",
  axis: "var(--axis)",
  tick: { fill: "var(--text-muted)", fontSize: 12 },
  cursor: { fill: "var(--hover)" }
} as const;
