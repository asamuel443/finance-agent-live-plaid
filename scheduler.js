const cron = require("node-cron");
const { execFile } = require("child_process");
const http = require("http");

const port = process.env.PORT || 3000;
const base = `http://localhost:${port}`;

function callReport() {
  http.get(`${base}/api/report`, res => {
    let data = "";
    res.on("data", c => data += c);
    res.on("end", () => console.log("Daily report generated:", data));
  }).on("error", err => console.error("Report error:", err.message));
}

const tz = process.env.REPORT_TIMEZONE || "UTC";

// Every day at 20:00 in the configured timezone.
cron.schedule("0 20 * * *", callReport, { timezone: tz });

console.log(`Finance scheduler running. Daily report: 8:00 PM ${tz}.`);
