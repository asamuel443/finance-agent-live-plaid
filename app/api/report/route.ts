import { NextResponse } from "next/server";
import { reportTimeZone } from "@/lib/config";
import { sendDailyReport } from "@/lib/email";
import { localDate } from "@/lib/finance";
import { errorResponse } from "@/lib/http";
import { buildDailyReport } from "@/lib/report";
import { loadTransactions } from "@/lib/transactions";

/** Builds today's report and emails it. Called by the scheduler; POST because it has a side effect. */
export async function POST() {
  try {
    const { transactions, annualTakeHome } = await loadTransactions();
    const report = buildDailyReport(transactions, annualTakeHome, localDate(reportTimeZone()));
    const email = await sendDailyReport(report);
    return NextResponse.json({ ...report, email });
  } catch (e) {
    return errorResponse(e, "Unable to generate report");
  }
}
