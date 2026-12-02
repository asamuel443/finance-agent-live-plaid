import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/http";
import { loadTransactions } from "@/lib/transactions";

export async function GET() {
  try {
    return NextResponse.json(await loadTransactions());
  } catch (e) {
    return errorResponse(e, "Unable to retrieve transactions");
  }
}
