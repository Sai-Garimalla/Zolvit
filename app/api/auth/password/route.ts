import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import { getSessionFromCookies } from "@/lib/auth";
import { hashPassword, initDb, verifyPassword } from "@/lib/db";
import type { UserRow } from "@/lib/types";
import {
  getSafeErrorMessage,
  logSanitizedError,
  parseJsonBody,
} from "@/lib/validation";

interface UserPacket extends RowDataPacket, UserRow {}

export async function PUT(request: Request) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = await parseJsonBody(request);
    if (parsed.error || !parsed.body || typeof parsed.body !== "object") {
      return NextResponse.json(
        { error: parsed.error || "Invalid request payload." },
        { status: 400 }
      );
    }

    const body = parsed.body as {
      currentPassword?: unknown;
      newPassword?: unknown;
    };

    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Current password and new password are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      return NextResponse.json(
        { error: "New password must be between 6 and 128 characters." },
        { status: 400 }
      );
    }

    const pool = await initDb();
    const [rows] = await pool.query<UserPacket[]>(
      "SELECT id, username, password FROM users WHERE id = ? LIMIT 1",
      [session.userId]
    );

    const user = rows[0];
    if (!user || !(await verifyPassword(currentPassword, user.password))) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    const hashed = await hashPassword(newPassword);
    await pool.query("UPDATE users SET password = ? WHERE id = ?", [
      hashed,
      user.id,
    ]);

    await logActivity(pool, {
      actor: user.username,
      action: "PASSWORD_CHANGE",
      entityType: "auth",
      entityId: user.id,
      summary: `Updated account password for ${user.username}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logSanitizedError("PUT /api/auth/password", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to update password.") },
      { status: 500 }
    );
  }
}
