import { Configuration, PlaidApi, PlaidEnvironments } from "plaid/legacy";

let client: PlaidApi | undefined;

/** Lazily built so demo mode never needs Plaid credentials. */
export function plaidClient(): PlaidApi {
  if (client) return client;

  const env = (process.env.PLAID_ENV || "sandbox").toLowerCase();
  const basePath = PlaidEnvironments[env];
  if (!basePath) {
    throw new Error(`Unknown PLAID_ENV "${env}". Use "sandbox" or "production".`);
  }

  client = new PlaidApi(new Configuration({
    basePath,
    baseOptions: {
      headers: {
        "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID ?? "",
        "PLAID-SECRET": process.env.PLAID_SECRET ?? ""
      }
    }
  }));
  return client;
}
