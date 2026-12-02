/** Server-side settings, read from the environment (`.env.local`). */

/** With no Plaid keys configured, the app serves generated sample data instead. */
export function isDemoMode(): boolean {
  return !process.env.PLAID_CLIENT_ID || !process.env.PLAID_SECRET;
}

const DEMO_TAKE_HOME = 60000;

export function annualTakeHome(): number {
  const value = Number(process.env.ANNUAL_TAKE_HOME);
  if (Number.isFinite(value) && value > 0) return value;
  return isDemoMode() ? DEMO_TAKE_HOME : 0;
}

export function reportTimeZone(): string {
  return process.env.REPORT_TIMEZONE || "UTC";
}
