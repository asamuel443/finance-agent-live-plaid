/** Server-side settings, read from the environment (`.env.local`). */

/** With no Plaid keys configured, the app serves generated sample data instead. */
export function isDemoMode(): boolean {
  return !process.env.PLAID_CLIENT_ID || !process.env.PLAID_SECRET;
}

const DEMO_TAKE_HOME = 60000;

/** Demo mode always uses a sample income, so real income is never shown next to sample data. */
export function annualTakeHome(): number {
  if (isDemoMode()) return DEMO_TAKE_HOME;
  const value = Number(process.env.ANNUAL_TAKE_HOME);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function reportTimeZone(): string {
  return process.env.REPORT_TIMEZONE || "UTC";
}
