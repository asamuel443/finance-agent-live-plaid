import { Resend } from "resend";
import { BENCHMARK } from "./finance";
import { money, percent } from "./format";
import type { DailyReport } from "./types";

export type EmailResult = { sent: true; id?: string } | { sent: false; reason: string };

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const LABEL = { need: "Need", want: "Want", ignore: "Ignored" } as const;

export function renderReportHtml(report: DailyReport): string {
  const rows = report.transactions.map(t => `
      <tr>
        <td>${escapeHtml(t.merchant)}</td>
        <td>${LABEL[t.classification]}</td>
        <td style="text-align:right">${money(t.amount)}</td>
      </tr>`).join("");

  return `
  <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#0b0b0b;max-width:560px">
    <h1 style="font-size:20px">Daily finance report: ${report.date}</h1>
    <p>Today's share of take-home income: <b>${money(report.income)}</b></p>
    <table cellpadding="6" style="border-collapse:collapse">
      <tr><td>Needs</td><td style="text-align:right">${money(report.needs)}</td><td>${percent(report.needsPct)} (target ${BENCHMARK.needs}%)</td></tr>
      <tr><td>Wants</td><td style="text-align:right">${money(report.wants)}</td><td>${percent(report.wantsPct)} (target ${BENCHMARK.wants}%)</td></tr>
      <tr><td>Savings</td><td style="text-align:right">${money(report.savings)}</td><td>${percent(report.savingsPct)} (target ${BENCHMARK.savings}%)</td></tr>
    </table>
    <h2 style="font-size:16px">Transactions</h2>
    <table cellpadding="6" style="border-collapse:collapse;width:100%">
      <tr><th align="left">Merchant</th><th align="left">Type</th><th align="right">Amount</th></tr>
      ${rows || `<tr><td colspan="3">No spending today.</td></tr>`}
    </table>
  </div>`;
}

export async function sendDailyReport(report: DailyReport): Promise<EmailResult> {
  const { RESEND_API_KEY, REPORT_FROM_EMAIL, REPORT_TO_EMAIL } = process.env;
  if (!RESEND_API_KEY || !REPORT_FROM_EMAIL || !REPORT_TO_EMAIL) {
    return { sent: false, reason: "Set RESEND_API_KEY, REPORT_FROM_EMAIL and REPORT_TO_EMAIL to enable email." };
  }

  const { data, error } = await new Resend(RESEND_API_KEY).emails.send({
    from: REPORT_FROM_EMAIL,
    to: REPORT_TO_EMAIL,
    subject: `Finance report: ${report.date}`,
    html: renderReportHtml(report)
  });

  return error ? { sent: false, reason: error.message } : { sent: true, id: data?.id };
}
