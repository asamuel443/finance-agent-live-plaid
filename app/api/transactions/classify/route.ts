import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/config";
import { readState, writeState } from "@/lib/state";
import type { Classification } from "@/lib/types";

const CLASSIFICATIONS: Classification[] = ["need", "want", "ignore"];

export async function POST(request: Request) {
  const { id, classification } = await request.json();
  if (typeof id !== "string" || !CLASSIFICATIONS.includes(classification)) {
    return NextResponse.json({ error: "Expected { id, classification: need | want | ignore }" }, { status: 400 });
  }

  // Demo overrides live in the visitor's browser, so a hosted demo needs no writable disk.
  if (isDemoMode()) return NextResponse.json({ ok: true });

  const state = readState();
  state.overrides[id] = classification;
  if (state.transactions[id]) state.transactions[id].classification = classification;
  writeState(state);

  return NextResponse.json({ ok: true });
}
