"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { inPeriod, localDate, spendingByCategory, spendingTrend, summarize } from "@/lib/finance";
import { money } from "@/lib/format";
import type { Classification, Transaction, TransactionsResponse } from "@/lib/types";
import AllocationChart from "./AllocationChart";
import CategoryChart from "./CategoryChart";
import ConnectBankButton from "./ConnectBankButton";
import SummaryCards from "./SummaryCards";
import TransactionTable from "./TransactionTable";
import TrendChart from "./TrendChart";

const PERIODS = [
  { days: 1, label: "Today" },
  { days: 7, label: "Last 7 days" },
  { days: 30, label: "Last 30 days" },
  { days: 90, label: "Last 90 days" },
  { days: 180, label: "Last 6 months" },
  { days: 365, label: "Last year" }
];

// In demo mode, a visitor's reclassifications are kept in their own browser.
const DEMO_OVERRIDES_KEY = "finance-agent:demo-overrides";

function readDemoOverrides(): Record<string, Classification> {
  try {
    return JSON.parse(localStorage.getItem(DEMO_OVERRIDES_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveDemoOverride(id: string, classification: Classification) {
  try {
    localStorage.setItem(DEMO_OVERRIDES_KEY, JSON.stringify({ ...readDemoOverrides(), [id]: classification }));
  } catch {
    // Storage unavailable (private mode): the change still applies for this visit.
  }
}

function applyDemoOverrides(transactions: Transaction[]): Transaction[] {
  const overrides = readDemoOverrides();
  return transactions.map(t => (overrides[t.id] ? { ...t, classification: overrides[t.id] } : t));
}

export default function Dashboard() {
  const [data, setData] = useState<TransactionsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [annual, setAnnual] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/transactions");
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      if (body.demo) body.transactions = applyDemoOverrides(body.transactions);
      setData(body);
      setAnnual(body.annualTakeHome);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load transactions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const today = localDate();
  const period = useMemo(() => inPeriod(data?.transactions ?? [], days, today), [data, days, today]);
  const summary = useMemo(() => summarize(period, annual, days), [period, annual, days]);
  const categories = useMemo(() => spendingByCategory(period), [period]);
  const bucket = days > 31 ? "week" : "day";
  const trend = useMemo(() => spendingTrend(period, days, today, bucket === "week" ? 7 : 1), [period, days, today, bucket]);

  // Optimistic: update the row now, roll back if the server rejects it.
  async function classify(id: string, classification: Classification) {
    const previous = data;
    setData(d => d && { ...d, transactions: d.transactions.map(t => (t.id === id ? { ...t, classification } : t)) });
    if (data?.demo) {
      saveDemoOverride(id, classification);
      return;
    }
    const res = await fetch("/api/transactions/classify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, classification })
    });
    if (!res.ok) {
      setData(previous);
      setError("Couldn't save that change. Try again.");
    }
  }

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1>Finance Agent</h1>
          <p className="muted">Your spending, scored against the 50/30/20 rule.</p>
        </div>
        <div className="toolbar">
          <select aria-label="Period" value={days} onChange={e => setDays(Number(e.target.value))}>
            {PERIODS.map(p => <option key={p.days} value={p.days}>{p.label}</option>)}
          </select>
          <button className="button" onClick={load} disabled={loading}>{loading ? "Syncing…" : "Refresh"}</button>
          {data?.connected
            ? <span className="status"><span className="status__dot" aria-hidden />{data.institutionName}</span>
            : data && <ConnectBankButton onConnected={load} onError={setError} />}
        </div>
      </header>

      {data?.demo && (
        <div className="banner">
          <strong>Demo mode.</strong> You're looking at generated sample data. Add Plaid keys to <code>.env.local</code> to connect a real bank.
        </div>
      )}
      {error && <div className="banner banner--error" role="alert">{error}</div>}

      <div className="income">
        <label htmlFor="annual">Annual take-home pay</label>
        <input
          id="annual"
          type="number"
          min={0}
          step={1000}
          value={annual || ""}
          placeholder="e.g. 60000"
          onChange={e => setAnnual(Number(e.target.value))}
        />
        <span className="muted">After tax. Set <code>ANNUAL_TAKE_HOME</code> in <code>.env.local</code> to save it.</span>
      </div>

      {loading && !data ? (
        <p className="empty">Loading transactions…</p>
      ) : (
        <>
          <SummaryCards summary={summary} days={days} annualTakeHome={annual} />

          {summary.savings < 0 && (
            <div className="banner banner--error" role="status">
              You spent {money(-summary.savings)} more than you earned in this period.
            </div>
          )}

          <section className="chart-grid">
            <AllocationChart summary={summary} />
            <CategoryChart data={categories} />
          </section>
          <TrendChart data={trend} bucket={bucket} />
          <TransactionTable transactions={period} onClassify={classify} />
        </>
      )}
    </main>
  );
}
