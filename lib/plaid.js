import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";

const env = (process.env.PLAID_ENV || "development").toLowerCase();
const basePath = PlaidEnvironments[env] || PlaidEnvironments.development;

if (!process.env.PLAID_CLIENT_ID || !process.env.PLAID_SECRET) {
  console.warn("Plaid credentials are not configured.");
}

const configuration = new Configuration({
  basePath,
  baseOptions: {
    headers: {
      "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID || "",
      "PLAID-SECRET": process.env.PLAID_SECRET || ""
    }
  }
});

export const plaid = new PlaidApi(configuration);
