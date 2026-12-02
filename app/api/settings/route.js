import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    annualTakeHome: Number(process.env.ANNUAL_TAKE_HOME || 0)
  });
}
