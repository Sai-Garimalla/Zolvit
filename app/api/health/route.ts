import { NextResponse } from "next/server";
import { initDb } from "@/lib/db";
import { logSanitizedError } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const pool = await initDb();
    await pool.query("SELECT 1");
    return NextResponse.json({ status: "ok", db: "connected" });
  } catch (error) {
    logSanitizedError("GET /api/health", error);
    return NextResponse.json(
      { status: "error", db: "disconnected" },
      { status: 503 }
    );
  }
}
