import { inPeriod, summarize } from "./finance";
import type { DailyReport, Transaction } from "./types";

/** One day's summary. `today` must be in the report timezone, not UTC, or an evening report covers tomorrow. */
export function buildDailyReport(transactions: Transaction[], annualTakeHome: number, today: string): DailyReport {
  const todays = inPeriod(transactions, 1, today);
  return {
    date: today,
    transactions: todays,
    ...summarize(todays, annualTakeHome, 1)
  };
}
