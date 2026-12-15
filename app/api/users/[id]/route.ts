import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import { canAdminRecords, getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import {
  getSafeErrorMessage,
  logSanitizedError,
  normalizeUserRole,
  parseJsonBody,
  parseRecordId,
} from "@/lib/validation";

interface UserPacket extends RowDataPacket {
  id: number;
  username: string;
  role: string;
  is_active: number | boolean;
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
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

    const { id: idParam } = await context.params;
    const id = parseRecordId(idParam);
    if (!id) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    const parsed = await parseJsonBody(request);
    if (parsed.error || !parsed.body || typeof parsed.body !== "object") {
      return NextResponse.json(
        { error: parsed.error || "Invalid request payload." },
        { status: 400 }
      );
    }

    const body = parsed.body as { role?: unknown; is_active?: unknown };
    const nextRole =
      body.role !== undefined ? normalizeUserRole(body.role) : undefined;
    if (body.role !== undefined && !nextRole) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    const nextActive =
      typeof body.is_active === "boolean" ? body.is_active : undefined;

    if (nextRole === undefined && nextActive === undefined) {
      return NextResponse.json(
        { error: "Provide role or is_active to update." },
        { status: 400 }
      );
    }

    if (id === session.userId) {
      if (nextRole && nextRole !== "admin") {
        return NextResponse.json(
          { error: "You cannot demote your own active admin account." },
          { status: 400 }
        );
      }
      if (nextActive === false) {
        return NextResponse.json(
          { error: "You cannot deactivate your own active account." },
          { status: 400 }
        );
      }
    }

    const pool = await initDb();
    const [existingRows] = await pool.query<UserPacket[]>(
      "SELECT id, username, role, is_active FROM users WHERE id = ? LIMIT 1",
      [id]
    );
    const target = existingRows[0];
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const finalRole = nextRole ?? target.role;
    const finalActive =
      nextActive !== undefined ? nextActive : Boolean(target.is_active);

    await pool.query<ResultSetHeader>(
      "UPDATE users SET role = ?, is_active = ? WHERE id = ?",
      [finalRole, finalActive ? 1 : 0, id]
    );

    await logActivity(pool, {
      actor: session.username,
      action: "USER_ACCESS_UPDATE",
      entityType: "user",
      entityId: id,
      summary: `Updated @${target.username}: role=${finalRole}, active=${finalActive}`,
    });

    return NextResponse.json({
      user: {
        id: target.id,
        username: target.username,
        role: finalRole,
        is_active: finalActive,
      },
    });
  } catch (error) {
    logSanitizedError("PATCH /api/users/[id]", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to update user access.") },
      { status: 500 }
    );
  }
}
