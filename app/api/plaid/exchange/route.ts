import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/http";
import { plaidClient } from "@/lib/plaid";
import { readState, writeState } from "@/lib/state";

/** Step 2: trade Link's one-time public token for a long-lived access token, stored server-side only. */
export async function POST(request: Request) {
  const { public_token, institution } = await request.json();
  if (typeof public_token !== "string") {
    return NextResponse.json({ error: "Missing public_token" }, { status: 400 });
  }

  try {
    const { data } = await plaidClient().itemPublicTokenExchange({ public_token });
    writeState({
      ...readState(),
      accessToken: data.access_token,
      itemId: data.item_id,
      institutionName: institution?.name || "Bank",
      connectedAt: new Date().toISOString(),
      // A new connection starts a fresh sync.
      cursor: null,
      transactions: {}
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e, "Unable to exchange Plaid token");
  }
}
