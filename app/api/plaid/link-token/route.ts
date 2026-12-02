import { NextResponse } from "next/server";
import { CountryCode, Products } from "plaid/legacy";
import { isDemoMode } from "@/lib/config";
import { errorResponse } from "@/lib/http";
import { plaidClient } from "@/lib/plaid";

/** Step 1 of connecting a bank: a short-lived token that opens Plaid Link in the browser. */
export async function POST() {
  if (isDemoMode()) {
    return NextResponse.json({ error: "Demo mode: add PLAID_CLIENT_ID and PLAID_SECRET to .env.local to connect a bank." }, { status: 400 });
  }

  try {
    const { data } = await plaidClient().linkTokenCreate({
      user: { client_user_id: "local-user" },
      client_name: "Finance Agent",
      products: [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: "en",
      redirect_uri: process.env.PLAID_REDIRECT_URI || undefined
    });
    return NextResponse.json({ link_token: data.link_token });
  } catch (e) {
    return errorResponse(e, "Unable to create Plaid Link token");
  }
}
