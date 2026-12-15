import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { canAdminRecords, getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import type { TeamUserItem, UserRole } from "@/lib/types";
import { getSafeErrorMessage, logSanitizedError } from "@/lib/validation";

interface TeamUserPacket extends RowDataPacket {
  id: number;
  username: string;
  role: string;
  is_active: number | boolean;
  created_at: string;
}

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canAdminRecords(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Admin role required." },
        { status: 403 }
      );
    }

    const pool = await initDb();
    const [rows] = await pool.query<TeamUserPacket[]>(
      "SELECT id, username, role, is_active, created_at FROM users ORDER BY id ASC"
    );

    const users: TeamUserItem[] = rows.map((row) => ({
      id: row.id,
      username: row.username,
      role:
        row.role === "admin" || row.role === "manager" || row.role === "viewer"
          ? (row.role as UserRole)
          : "manager",
      is_active: Boolean(row.is_active),
      created_at: row.created_at,
    }));

    return NextResponse.json({ users });
  } catch (error) {
    logSanitizedError("GET /api/users", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to load team users.") },
      { status: 500 }
    );
  }
}
