import { NextResponse } from "next/server";
import { readState } from "../../../lib/state";
import { syncAll } from "../../../lib/sync";

export async function GET() {
  try {
    const state = await syncAll(readState());
    const transactions = Object.values(state.transactions)
      .filter(t => t.amount > 0)
      .sort((a,b) => b.date.localeCompare(a.date));

    return NextResponse.json({
      connected: Boolean(state.accessToken),
      institutionName: state.institutionName,
      accountName: state.accountName,
      transactions
    });
  } catch (e) {
    console.error(e?.response?.data || e);
    return NextResponse.json(
      { error: e?.response?.data?.error_message || e.message || "Unable to retrieve transactions" },
      { status: 500 }
    );
  }
}
