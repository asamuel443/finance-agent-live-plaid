const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const currencyWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function money(n: number): string {
  return currency.format(n);
}

/** Currency without cents, for axis ticks and headline figures. */
export function moneyWhole(n: number): string {
  return currencyWhole.format(n);
}

export function percent(n: number): string {
  return `${n.toFixed(1)}%`;
}

/** "2026-03-07" → "Mar 7". */
export function shortDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
