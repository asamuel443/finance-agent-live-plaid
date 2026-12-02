import { describe, expect, it, vi } from "vitest";
import { syncTransactions, toTransaction, type PlaidLikeTransaction, type SyncClient } from "@/lib/sync";
import type { AppState } from "@/lib/types";

function plaidTx(id: string, overrides: Partial<PlaidLikeTransaction> = {}): PlaidLikeTransaction {
  return { transaction_id: id, date: "2026-03-15", name: "STARBUCKS #123", merchant_name: "Starbucks", amount: 6.5, pending: false, ...overrides };
}

function state(overrides: Partial<AppState> = {}): AppState {
  return {
    accessToken: "access-sandbox-test",
    itemId: "item",
    institutionName: "Test Bank",
    cursor: null,
    transactions: {},
    overrides: {},
    connectedAt: null,
    ...overrides
  };
}

/** A fake Plaid client that returns the given pages in order. */
function fakeClient(pages: { added?: PlaidLikeTransaction[]; modified?: PlaidLikeTransaction[]; removed?: string[]; next_cursor: string; has_more: boolean }[]) {
  const transactionsSync = vi.fn();
  for (const page of pages) {
    transactionsSync.mockResolvedValueOnce({
      data: {
        added: page.added ?? [],
        modified: page.modified ?? [],
        removed: (page.removed ?? []).map(transaction_id => ({ transaction_id })),
        next_cursor: page.next_cursor,
        has_more: page.has_more
      }
    });
  }
  return { transactionsSync } as unknown as SyncClient & { transactionsSync: typeof transactionsSync };
}

describe("toTransaction", () => {
  it("prefers the clean merchant name and classifies the transaction", () => {
    expect(toTransaction(plaidTx("t1"))).toMatchObject({ id: "t1", merchant: "Starbucks", classification: "want" });
  });

  it("falls back to the raw name, then to Unknown", () => {
    expect(toTransaction(plaidTx("t1", { merchant_name: null })).merchant).toBe("STARBUCKS #123");
    expect(toTransaction(plaidTx("t1", { merchant_name: null, name: null })).merchant).toBe("Unknown");
  });
});

describe("syncTransactions", () => {
  it("does nothing without a connected bank", async () => {
    const client = fakeClient([]);
    const before = state({ accessToken: null });
    expect(await syncTransactions(before, client)).toBe(before);
    expect(client.transactionsSync).not.toHaveBeenCalled();
  });

  it("follows pagination and passes the cursor along", async () => {
    const client = fakeClient([
      { added: [plaidTx("a")], next_cursor: "c1", has_more: true },
      { added: [plaidTx("b")], next_cursor: "c2", has_more: false }
    ]);

    const after = await syncTransactions(state({ cursor: "c0" }), client);

    expect(Object.keys(after.transactions)).toEqual(["a", "b"]);
    expect(after.cursor).toBe("c2");
    expect(client.transactionsSync.mock.calls.map(([req]) => req.cursor)).toEqual(["c0", "c1"]);
  });

  it("applies modifications and removals", async () => {
    const client = fakeClient([
      { modified: [plaidTx("a", { amount: 9, pending: false })], removed: ["b"], next_cursor: "c1", has_more: false }
    ]);
    const before = state({
      transactions: {
        a: toTransaction(plaidTx("a", { amount: 6.5, pending: true })),
        b: toTransaction(plaidTx("b"))
      }
    });

    const after = await syncTransactions(before, client);

    expect(after.transactions.a).toMatchObject({ amount: 9, pending: false });
    expect(after.transactions.b).toBeUndefined();
  });

  it("keeps manual overrides when a transaction is updated", async () => {
    const client = fakeClient([{ modified: [plaidTx("a")], next_cursor: "c1", has_more: false }]);
    const after = await syncTransactions(state({ overrides: { a: "need" } }), client);
    expect(after.transactions.a.classification).toBe("need");
  });

  it("carries an override from a pending charge to the posted transaction that replaces it", async () => {
    const client = fakeClient([
      { added: [plaidTx("posted", { pending_transaction_id: "pending" })], removed: ["pending"], next_cursor: "c1", has_more: false }
    ]);
    const before = state({
      transactions: { pending: toTransaction(plaidTx("pending", { pending: true }), "need") },
      overrides: { pending: "need" }
    });

    const after = await syncTransactions(before, client);

    expect(after.transactions.pending).toBeUndefined();
    expect(after.transactions.posted.classification).toBe("need");
    expect(after.overrides.posted).toBe("need");
  });

  it("doesn't mutate the input state", async () => {
    const client = fakeClient([{ added: [plaidTx("a")], next_cursor: "c1", has_more: false }]);
    const before = state();
    await syncTransactions(before, client);
    expect(before.transactions).toEqual({});
    expect(before.cursor).toBeNull();
  });
});
