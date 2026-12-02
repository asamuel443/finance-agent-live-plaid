import { NextResponse } from "next/server";

/** Logs the error and returns a JSON 500, preferring Plaid's human-readable message when there is one. */
export function errorResponse(e: unknown, fallback: string): NextResponse {
  const plaidMessage = (e as { response?: { data?: { error_message?: string } } })?.response?.data?.error_message;
  console.error((e as { response?: { data?: unknown } })?.response?.data ?? e);
  return NextResponse.json({ error: plaidMessage || (e instanceof Error ? e.message : fallback) }, { status: 500 });
}
