import { NextResponse } from "next/server";
import { plaid } from "../../../../lib/plaid";
import { readState, writeState } from "../../../../lib/state";

export async function POST(request) {
  try {
    const { public_token, institution, accounts } = await request.json();
    if (!public_token) return NextResponse.json({ error: "Missing public_token" }, { status: 400 });

    const exchange = await plaid.itemPublicTokenExchange({ public_token });
    const state = readState();

    state.accessToken = exchange.data.access_token;
    state.itemId = exchange.data.item_id;
    state.institutionName = institution?.name || "Bank";
    state.accountId = accounts?.[0]?.id || null;
    state.accountName = accounts?.[0]?.name || null;
    state.connectedAt = new Date().toISOString();
    state.cursor = null;

    writeState(state);

    return NextResponse.json({ ok: true, institutionName: state.institutionName });
  } catch (e) {
    console.error(e?.response?.data || e);
    return NextResponse.json(
      { error: e?.response?.data?.error_message || e.message || "Unable to exchange Plaid token" },
      { status: 500 }
    );
  }
}
