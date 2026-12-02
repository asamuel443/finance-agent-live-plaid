import { NextResponse } from "next/server";
import { plaid } from "../../../../lib/plaid";

export async function POST() {
  try {
    const response = await plaid.linkTokenCreate({
      user: { client_user_id: "local-personal-user" },
      client_name: "Personal Finance Agent",
      products: ["transactions"],
      country_codes: ["US"],
      language: "en",
      redirect_uri: process.env.PLAID_REDIRECT_URI || undefined
    });

    return NextResponse.json({ link_token: response.data.link_token });
  } catch (e) {
    console.error(e?.response?.data || e);
    return NextResponse.json(
      { error: e?.response?.data?.error_message || e.message || "Unable to create Plaid Link token" },
      { status: 500 }
    );
  }
}
