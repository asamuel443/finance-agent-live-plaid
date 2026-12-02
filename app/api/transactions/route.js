import { NextResponse } from "next/server";
import { plaid } from "../../../lib/plaid";
import { readState, writeState } from "../../../lib/state";
import { classify } from "../../../lib/categorize";

async function syncAll(state) {
  if (!state.accessToken) return state;

  let cursor = state.cursor || undefined;
  let hasMore = true;

  while (hasMore) {
    const response = await plaid.transactionsSync({
      access_token: state.accessToken,
      cursor
    });

    for (const tx of response.data.added || []) {
      // Plaid transaction amount is positive for money leaving the account.
      // Income/credits are kept but excluded from expense calculations.
      const id = tx.transaction_id;
      state.transactions[id] = {
        id,
        date: tx.date,
        merchant: tx.merchant_name || tx.name || "Unknown",
        name: tx.name || "",
        amount: Number(tx.amount || 0),
        category: tx.category || [],
        personalFinanceCategory: tx.personal_finance_category || null,
        pending: Boolean(tx.pending),
        classification: classify(tx, state.overrides[id])
      };
    }

    for (const tx of response.data.modified || []) {
      const existing = state.transactions[tx.transaction_id];
      if (existing) {
        existing.date = tx.date;
        existing.merchant = tx.merchant_name || tx.name || existing.merchant;
        existing.name = tx.name || existing.name;
        existing.amount = Number(tx.amount || 0);
        existing.pending = Boolean(tx.pending);
      }
    }

    for (const removed of response.data.removed || []) {
      delete state.transactions[removed.transaction_id];
    }

    cursor = response.data.next_cursor;
    hasMore = response.data.has_more;
  }

  state.cursor = cursor;
  writeState(state);
  return state;
}

export async function GET() {
  try {
    const state = await syncAll(readState());
    const transactions = Object.values(state.transactions)
      .filter(t => t.amount > 0)
      .sort((a,b) => b.date.localeCompare(a.date));

    return NextResponse.json({
      connected: Boolean(state.accessToken),
      institutionName: state.institutionName,
      accountName: state.accountName,
      transactions
    });
  } catch (e) {
    console.error(e?.response?.data || e);
    return NextResponse.json(
      { error: e?.response?.data?.error_message || e.message || "Unable to retrieve transactions" },
      { status: 500 }
    );
  }
}
