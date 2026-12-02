import { NextResponse } from "next/server";
import { readState, writeState } from "@/lib/state";
import type { Classification } from "@/lib/types";

const CLASSIFICATIONS: Classification[] = ["need", "want", "ignore"];

export async function POST(request: Request) {
  const { id, classification } = await request.json();
  if (typeof id !== "string" || !CLASSIFICATIONS.includes(classification)) {
    return NextResponse.json({ error: "Expected { id, classification: need | want | ignore }" }, { status: 400 });
  }

  const state = readState();
  state.overrides[id] = classification;
  if (state.transactions[id]) state.transactions[id].classification = classification;
  writeState(state);

  return NextResponse.json({ ok: true });
}
