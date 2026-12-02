import { NextResponse } from "next/server";
import { readState } from "../../../lib/state";
import { calculate } from "../../../lib/finance";

function periodTransactions(state, days) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days + 1);
  const iso = cutoff.toISOString().slice(0,10);
  return Object.values(state.transactions).filter(t => t.date >= iso && t.amount > 0);
}

export async function GET() {
  const state = readState();
  const days = 1;
  const tx = periodTransactions(state, days).map(t => t);
  const classified = tx;
  const result = calculate(classified, Number(process.env.ANNUAL_TAKE_HOME || 0), days);

  return NextResponse.json({
    date: new Date().toLocaleDateString("en-US", { timeZone: process.env.REPORT_TIMEZONE || "UTC" }),
    transactions: tx,
    ...result
  });
}
