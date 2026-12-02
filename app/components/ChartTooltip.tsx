interface TooltipEntry {
  name?: string | number;
  value?: number | string | (number | string)[];
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  formatValue: (value: number) => string;
  formatLabel?: (label: string) => string;
}

/** Themed tooltip shared by every chart. Recharts injects `active`, `payload` and `label`. */
export default function ChartTooltip({ active, payload, label, formatValue, formatLabel }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="tooltip">
      <div className="tooltip__label">{formatLabel ? formatLabel(String(label)) : label}</div>
      {payload.map(entry => (
        <div className="tooltip__row" key={String(entry.name)}>
          <span className="tooltip__swatch" style={{ background: entry.color }} />
          <span>{entry.name}</span>
          <span className="tooltip__value">{formatValue(Number(entry.value))}</span>
        </div>
      ))}
    </div>
  );
}
