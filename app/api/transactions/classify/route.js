import { NextResponse } from "next/server";
import { readState, writeState } from "../../../../lib/state";
import { classify } from "../../../../lib/categorize";

export async function POST(request) {
  const { id, classification } = await request.json();
  if (!id || !["need","want","ignore"].includes(classification)) {
    return NextResponse.json({ error: "Invalid classification" }, { status: 400 });
  }

  const state = readState();
  state.overrides[id] = classification;

  if (state.transactions[id]) {
    state.transactions[id].classification = classification;
  }

  writeState(state);
  return NextResponse.json({ ok: true });
}
