import { describe, expect, it } from "vitest";
import { demoTransactions } from "@/lib/demo";
import { escapeHtml, renderReportHtml } from "@/lib/email";
import { buildDailyReport } from "@/lib/report";
import type { Transaction } from "@/lib/types";

const coffee: Transaction = {
  id: "t1",
  date: "2026-03-15",
  merchant: "Starbucks",
  category: "Food and drink",
  amount: 7.3,
  pending: false,
  classification: "want"
};

describe("buildDailyReport", () => {
  it("only includes the report day's spending", () => {
    const yesterday = { ...coffee, id: "t0", date: "2026-03-14" };
    const report = buildDailyReport([coffee, yesterday], 36500, "2026-03-15");
    expect(report.transactions).toEqual([coffee]);
    expect(report).toMatchObject({ date: "2026-03-15", income: 100, wants: 7.3, savings: 92.7 });
  });
});

describe("renderReportHtml", () => {
  it("escapes merchant names so they can't inject markup", () => {
    const report = buildDailyReport([{ ...coffee, merchant: `<img src=x onerror="alert(1)">` }], 36500, "2026-03-15");
    const html = renderReportHtml(report);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });

  it("says so when there was no spending", () => {
    expect(renderReportHtml(buildDailyReport([], 36500, "2026-03-15"))).toContain("No spending today.");
  });

  it("escapes all HTML-significant characters", () => {
    expect(escapeHtml(`a&b<c>"d"'e'`)).toBe("a&amp;b&lt;c&gt;&quot;d&quot;&#39;e&#39;");
  });
});

describe("demoTransactions", () => {
  it("is deterministic, so the demo looks the same on every load", () => {
    expect(demoTransactions("2026-03-15")).toEqual(demoTransactions("2026-03-15"));
  });

  it("covers a year, has unique IDs and exercises every classification", () => {
    const txs = demoTransactions("2026-03-15");
    const dates = txs.map(t => t.date).sort();
    expect(dates[0] >= "2025-03-16").toBe(true);
    expect(dates.at(-1)).toBe("2026-03-15");
    expect(new Set(txs.map(t => t.id)).size).toBe(txs.length);
    expect(new Set(txs.map(t => t.classification))).toEqual(new Set(["need", "want", "ignore"]));
  });

  it("applies manual overrides", () => {
    const [first] = demoTransactions("2026-03-15");
    const flipped = first.classification === "need" ? "want" : "need";
    const again = demoTransactions("2026-03-15", { [first.id]: flipped });
    expect(again.find(t => t.id === first.id)?.classification).toBe(flipped);
  });
});
