import { pingDatabase } from "@app/db";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await pingDatabase(getDb());
  } catch {
    return NextResponse.json(
      { status: "error", service: "web", timestamp: new Date().toISOString() },
      { status: 503 },
    );
  }

  return NextResponse.json({
    status: "ok",
    service: "web",
    timestamp: new Date().toISOString(),
  });
}
