import { describe, expect, it } from "vitest";
import { addDays, inPeriod, localDate, periodIncome, spendingByCategory, spendingTrend, summarize } from "@/lib/finance";
import type { Transaction } from "@/lib/types";

function tx(overrides: Partial<Transaction>): Transaction {
  return {
    id: Math.random().toString(36).slice(2),
    date: "2026-03-15",
    merchant: "Test",
    category: "Other",
    amount: 10,
    pending: false,
    classification: "want",
    ...overrides
  };
}

describe("dates", () => {
  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2024-03-01", -1)).toBe("2024-02-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("isn't thrown off by a daylight-saving change", () => {
    // US clocks spring forward on 2026-03-08.
    expect(addDays("2026-03-07", 2)).toBe("2026-03-09");
  });

  it("returns the calendar date in the requested timezone, not UTC", () => {
    // 9 PM in New York is already the next day in UTC.
    const evening = new Date("2026-06-02T01:00:00Z");
    expect(localDate("America/New_York", evening)).toBe("2026-06-01");
    expect(localDate("UTC", evening)).toBe("2026-06-02");
  });
});

describe("periodIncome", () => {
  it("prorates annual income by days", () => {
    expect(periodIncome(36500, 1)).toBe(100);
    expect(periodIncome(73000, 30)).toBe(6000);
  });
});

describe("inPeriod", () => {
  const today = "2026-03-15";
  const transactions = [
    tx({ id: "today", date: "2026-03-15" }),
    tx({ id: "edge", date: "2026-03-09" }),
    tx({ id: "too-old", date: "2026-03-08" }),
    tx({ id: "future", date: "2026-03-16" }),
    tx({ id: "refund", date: "2026-03-14", amount: -25 })
  ];

  it("includes exactly the last N days, ending today", () => {
    expect(inPeriod(transactions, 7, today).map(t => t.id)).toEqual(["today", "edge"]);
  });

  it("covers only today for a 1-day period", () => {
    expect(inPeriod(transactions, 1, today).map(t => t.id)).toEqual(["today"]);
  });

  it("drops incoming money such as refunds and paychecks", () => {
    expect(inPeriod(transactions, 30, today).some(t => t.id === "refund")).toBe(false);
  });
});

describe("summarize", () => {
  it("treats savings as income left after needs and wants", () => {
    const s = summarize(
      [
        tx({ amount: 500, classification: "need" }),
        tx({ amount: 300, classification: "want" }),
        tx({ amount: 999, classification: "ignore" })
      ],
      36500 * 10, // $1,000 a day
      1
    );
    expect(s).toEqual({ income: 1000, needs: 500, wants: 300, savings: 200, needsPct: 50, wantsPct: 30, savingsPct: 20 });
  });

  it("allows negative savings when spending exceeds income", () => {
    const s = summarize([tx({ amount: 150, classification: "want" })], 36500, 1);
    expect(s.savings).toBe(-50);
    expect(s.savingsPct).toBe(-50);
  });

  it("returns zero percentages instead of NaN with no income", () => {
    const s = summarize([tx({ amount: 50 })], 0, 30);
    expect(s.wantsPct).toBe(0);
    expect(s.savingsPct).toBe(0);
  });
});

describe("spendingByCategory", () => {
  it("totals by category, largest first, skipping ignored", () => {
    const result = spendingByCategory([
      tx({ category: "Food", amount: 20 }),
      tx({ category: "Rent", amount: 900, classification: "need" }),
      tx({ category: "Food", amount: 15 }),
      tx({ category: "Transfer", amount: 500, classification: "ignore" })
    ]);
    expect(result).toEqual([
      { category: "Rent", amount: 900 },
      { category: "Food", amount: 35 }
    ]);
  });

  it("folds the long tail into 'Everything else'", () => {
    const result = spendingByCategory(
      ["A", "B", "C", "D"].map((category, i) => tx({ category, amount: 40 - i * 10 })),
      3
    );
    expect(result).toEqual([
      { category: "A", amount: 40 },
      { category: "B", amount: 30 },
      { category: "Everything else", amount: 30 }
    ]);
  });
});

describe("spendingTrend", () => {
  it("returns one point per day, filling zero-spend days", () => {
    const result = spendingTrend([tx({ date: "2026-03-14", amount: 12 })], 3, "2026-03-15");
    expect(result).toEqual([
      { date: "2026-03-13", amount: 0 },
      { date: "2026-03-14", amount: 12 },
      { date: "2026-03-15", amount: 0 }
    ]);
  });

  it("buckets into weeks with the last bucket ending today", () => {
    const result = spendingTrend(
      [tx({ date: "2026-03-01", amount: 5 }), tx({ date: "2026-03-08", amount: 7 }), tx({ date: "2026-03-14", amount: 3 })],
      14,
      "2026-03-14",
      7
    );
    expect(result).toEqual([
      { date: "2026-03-01", amount: 5 },
      { date: "2026-03-08", amount: 10 }
    ]);
  });
});
