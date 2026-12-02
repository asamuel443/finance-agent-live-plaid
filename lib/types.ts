export type Classification = "need" | "want" | "ignore";

/** A transaction as stored and shown by the app. */
export interface Transaction {
  id: string;
  /** Calendar date, `YYYY-MM-DD`. */
  date: string;
  merchant: string;
  /** Human-readable category, e.g. "Food and drink". */
  category: string;
  /** Plaid convention: positive is money leaving the account. */
  amount: number;
  pending: boolean;
  classification: Classification;
}

/** Everything persisted to `data/state.json`. */
export interface AppState {
  accessToken: string | null;
  itemId: string | null;
  institutionName: string | null;
  /** Plaid Transactions Sync cursor; `null` means sync from the beginning. */
  cursor: string | null;
  transactions: Record<string, Transaction>;
  /** Manual classifications, keyed by transaction ID. Always win over the rules. */
  overrides: Record<string, Classification>;
  connectedAt: string | null;
}

export interface Summary {
  income: number;
  needs: number;
  wants: number;
  savings: number;
  needsPct: number;
  wantsPct: number;
  savingsPct: number;
}

export interface DailyReport extends Summary {
  /** Report day, `YYYY-MM-DD`, in the report timezone. */
  date: string;
  transactions: Transaction[];
}

/** Response body of `GET /api/transactions`. */
export interface TransactionsResponse {
  demo: boolean;
  connected: boolean;
  institutionName: string | null;
  annualTakeHome: number;
  transactions: Transaction[];
}
