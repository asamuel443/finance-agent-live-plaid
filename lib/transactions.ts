import { annualTakeHome, isDemoMode, reportTimeZone } from "./config";
import { demoTransactions } from "./demo";
import { localDate } from "./finance";
import { plaidClient } from "./plaid";
import { readState, writeState } from "./state";
import { syncTransactions } from "./sync";
import type { TransactionsResponse } from "./types";

/** Single entry point for transaction data: Plaid when configured, sample data otherwise. */
export async function loadTransactions(): Promise<TransactionsResponse> {
  const state = readState();

  if (isDemoMode()) {
    return {
      demo: true,
      connected: true,
      institutionName: "Demo Bank",
      annualTakeHome: annualTakeHome(),
      transactions: sortNewestFirst(demoTransactions(localDate(reportTimeZone()), state.overrides))
    };
  }

  const synced = await syncTransactions(state, plaidClient());
  if (synced !== state) writeState(synced);

  return {
    demo: false,
    connected: Boolean(synced.accessToken),
    institutionName: synced.institutionName,
    annualTakeHome: annualTakeHome(),
    transactions: sortNewestFirst(Object.values(synced.transactions))
  };
}

function sortNewestFirst<T extends { date: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date));
}
