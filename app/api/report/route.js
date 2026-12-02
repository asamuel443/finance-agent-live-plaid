import { NextResponse } from "next/server";
import { readState } from "../../../lib/state";
import { syncAll } from "../../../lib/sync";
import { calculate } from "../../../lib/finance";
import { sendDailyReport } from "../../../lib/email";

function periodTransactions(state, days) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days + 1);
  const iso = cutoff.toISOString().slice(0,10);
  return Object.values(state.transactions).filter(t => t.date >= iso && t.amount > 0);
}

export async function GET() {
  try {
    // Pull the latest transactions so the report doesn't depend on the dashboard being opened.
    const state = await syncAll(readState());
    const days = 1;
    const tx = periodTransactions(state, days);
    const result = calculate(tx, Number(process.env.ANNUAL_TAKE_HOME || 0), days);

    const report = {
      date: new Date().toLocaleDateString("en-US", { timeZone: process.env.REPORT_TIMEZONE || "UTC" }),
      transactions: tx,
      ...result
    };

    const email = await sendDailyReport(report);
    return NextResponse.json({ ...report, email });
  } catch (e) {
    console.error(e?.response?.data || e);
    return NextResponse.json(
      { error: e?.response?.data?.error_message || e.message || "Unable to generate report" },
      { status: 500 }
    );
  }
}
