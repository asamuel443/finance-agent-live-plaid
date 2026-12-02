import type { PlaidApi } from "plaid/legacy";
import { categoryLabel, classify, type ClassifiableTransaction } from "./categorize";
import type { AppState, Classification, Transaction } from "./types";

/** The fields of a Plaid transaction the app keeps. Plaid's own `Transaction` type satisfies this. */
export interface PlaidLikeTransaction extends ClassifiableTransaction {
  transaction_id: string;
  date: string;
  amount: number;
  pending: boolean;
  /** Set on a posted transaction that replaces an earlier pending one. */
  pending_transaction_id?: string | null;
}

export type SyncClient = Pick<PlaidApi, "transactionsSync">;

export function toTransaction(tx: PlaidLikeTransaction, override?: Classification): Transaction {
  return {
    id: tx.transaction_id,
    date: tx.date,
    merchant: tx.merchant_name || tx.name || "Unknown",
    category: categoryLabel(tx),
    amount: tx.amount,
    pending: tx.pending,
    classification: classify(tx, override)
  };
}

/**
 * Applies every change since the saved cursor using Plaid's Transactions Sync,
 * paging until `has_more` is false. Returns a new state; the caller persists it.
 */
export async function syncTransactions(state: AppState, client: SyncClient): Promise<AppState> {
  if (!state.accessToken) return state;

  const transactions = { ...state.transactions };
  const overrides = { ...state.overrides };
  let cursor = state.cursor ?? undefined;
  let hasMore = true;

  while (hasMore) {
    const { data } = await client.transactionsSync({ access_token: state.accessToken, cursor });

    for (const tx of [...data.added, ...data.modified]) {
      // When a pending charge posts, Plaid removes it and adds a new transaction with a new ID.
      // Carry the user's override across so their choice isn't lost.
      const carried = tx.pending_transaction_id ? overrides[tx.pending_transaction_id] : undefined;
      if (carried && !overrides[tx.transaction_id]) overrides[tx.transaction_id] = carried;
      transactions[tx.transaction_id] = toTransaction(tx, overrides[tx.transaction_id]);
    }
    for (const removed of data.removed) {
      if (removed.transaction_id) delete transactions[removed.transaction_id];
    }

    cursor = data.next_cursor;
    hasMore = data.has_more;
  }

  return { ...state, transactions, overrides, cursor: cursor ?? null };
}
