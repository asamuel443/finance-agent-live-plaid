import { Resend } from "resend";

export async function sendDailyReport(report) {
  if (!process.env.RESEND_API_KEY || !process.env.REPORT_FROM_EMAIL || !process.env.REPORT_TO_EMAIL) {
    console.log("Email not configured; daily report:", report);
    return { sent: false, reason: "Email environment variables are not configured" };
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const rows = report.transactions.map(t =>
    `<tr><td>${t.date}</td><td>${escapeHtml(t.merchant)}</td><td>${t.classification}</td><td>$${t.amount.toFixed(2)}</td></tr>`
  ).join("");

  const html = `
  <h1>Daily Finance Report</h1>
  <p><b>Period income allocation:</b> $${report.income.toFixed(2)}</p>
  <ul>
    <li>Needs: $${report.needs.toFixed(2)} (${report.needsPct.toFixed(1)}%)</li>
    <li>Wants: $${report.wants.toFixed(2)} (${report.wantsPct.toFixed(1)}%)</li>
    <li>Savings: $${report.savings.toFixed(2)} (${report.savingsPct.toFixed(1)}%)</li>
  </ul>
  <h2>Transactions</h2>
  <table border="1" cellpadding="6" cellspacing="0">
    <tr><th>Date</th><th>Merchant</th><th>Classification</th><th>Amount</th></tr>
    ${rows || "<tr><td colspan='4'>No transactions</td></tr>"}
  </table>
  <p>Benchmark: 50% Needs / 30% Wants / 20% Savings.</p>`;

  return resend.emails.send({
    from: process.env.REPORT_FROM_EMAIL,
    to: process.env.REPORT_TO_EMAIL,
    subject: `Finance Report — ${report.date}`,
    html
  });
}

function escapeHtml(v) {
  return String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}
