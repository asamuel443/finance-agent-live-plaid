// Calls the running app's report endpoint at 8:00 PM every day in REPORT_TIMEZONE.
// Run with `npm run scheduler`, alongside `npm run dev` or `npm start`.
import cron from "node-cron";

const baseUrl = `http://localhost:${process.env.PORT || 3000}`;
const timezone = process.env.REPORT_TIMEZONE || "UTC";

async function sendReport() {
  try {
    const res = await fetch(`${baseUrl}/api/report`, { method: "POST" });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
    console.log(`[${new Date().toISOString()}] Report for ${body.date}:`, body.email.sent ? "emailed" : body.email.reason);
  } catch (err) {
    console.error(`[${new Date().toISOString()}] Report failed (is the app running at ${baseUrl}?):`, err.message);
  }
}

cron.schedule("0 20 * * *", sendReport, { timezone });
console.log(`Scheduler running. Daily report at 8:00 PM ${timezone}.`);
