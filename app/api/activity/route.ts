import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import type { ActivityLogItem } from "@/lib/types";
import { getSafeErrorMessage, logSanitizedError } from "@/lib/validation";

interface ActivityPacket extends RowDataPacket, ActivityLogItem {}

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limitRaw = Number(searchParams.get("limit") ?? "40");
    const limit =
      Number.isFinite(limitRaw) && limitRaw >= 1
        ? Math.min(100, Math.floor(limitRaw))
        : 40;
    const actionFilter = (searchParams.get("action") ?? "").trim().toUpperCase();

    const pool = await initDb();
    const whereSql = actionFilter ? "WHERE action = ?" : "";
    const params = actionFilter ? [actionFilter, limit] : [limit];

    const [rows] = await pool.query<ActivityPacket[]>(
      `SELECT id, actor, action, entity_type, entity_id, summary, created_at
       FROM activity_logs
       ${whereSql}
       ORDER BY id DESC
       LIMIT ?`,
      params
    );

    return NextResponse.json({ logs: rows });
  } catch (error) {
    logSanitizedError("GET /api/activity", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to load activity logs.") },
      { status: 500 }
    );
  }
}
