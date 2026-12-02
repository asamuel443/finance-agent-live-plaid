import type { Summary, Transaction } from "./types";

export const BENCHMARK = { needs: 50, wants: 30, savings: 20 } as const;

/** Today's date as `YYYY-MM-DD` in the given IANA timezone (defaults to the runtime's). */
export function localDate(timeZone?: string, now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

/** Shift a `YYYY-MM-DD` date by whole days. Uses UTC math so DST never skips or repeats a day. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Share of annual take-home income that belongs to a period of `days` days. */
export function periodIncome(annualTakeHome: number, days: number): number {
  return annualTakeHome * days / 365;
}

/** Outflows dated within the `days`-day window ending on `today`, inclusive. Keeps ignored ones so they can be reclassified. */
export function inPeriod(transactions: Transaction[], days: number, today: string): Transaction[] {
  const start = addDays(today, -(days - 1));
  return transactions.filter(t => t.amount > 0 && t.date >= start && t.date <= today);
}

function total(transactions: Transaction[], classification: Transaction["classification"]): number {
  return transactions
    .filter(t => t.classification === classification)
    .reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Savings is the residual: income not spent on needs or wants.
 * It doesn't depend on money actually moving into a savings account.
 */
export function summarize(transactions: Transaction[], annualTakeHome: number, days: number): Summary {
  const income = periodIncome(annualTakeHome, days);
  const needs = total(transactions, "need");
  const wants = total(transactions, "want");
  const savings = income - needs - wants;
  const pct = (n: number) => (income ? n / income * 100 : 0);

  return {
    income,
    needs,
    wants,
    savings,
    needsPct: pct(needs),
    wantsPct: pct(wants),
    savingsPct: pct(savings)
  };
}

/** Spending (needs + wants) per category, largest first. Categories past `limit` fold into "Everything else". */
export function spendingByCategory(transactions: Transaction[], limit = 8): { category: string; amount: number }[] {
  const totals = new Map<string, number>();
  for (const t of transactions) {
    if (t.classification === "ignore") continue;
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
  }

  const sorted = [...totals].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
  if (sorted.length <= limit) return sorted;

  const rest = sorted.slice(limit - 1).reduce((sum, c) => sum + c.amount, 0);
  return [...sorted.slice(0, limit - 1), { category: "Everything else", amount: rest }];
}

/**
 * Spending (needs + wants) over the window in buckets of `bucketDays` days, including zero-spend buckets.
 * Each bucket is labeled with its first date; the last bucket ends on `today`.
 */
export function spendingTrend(transactions: Transaction[], days: number, today: string, bucketDays = 1): { date: string; amount: number }[] {
  const buckets = Math.ceil(days / bucketDays);
  const firstDay = addDays(today, -(buckets * bucketDays - 1));
  const totals = new Array<number>(buckets).fill(0);

  for (const t of transactions) {
    if (t.classification === "ignore" || t.date < firstDay || t.date > today) continue;
    const offset = Math.round((Date.parse(t.date) - Date.parse(firstDay)) / 86_400_000);
    totals[Math.floor(offset / bucketDays)] += t.amount;
  }

  return totals.map((amount, i) => ({ date: addDays(firstDay, i * bucketDays), amount }));
}
