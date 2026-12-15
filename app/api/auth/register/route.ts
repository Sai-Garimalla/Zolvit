import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import { createAuthResponse } from "@/lib/auth";
import { hashPassword, initDb } from "@/lib/db";
import {
  getSafeErrorMessage,
  logSanitizedError,
  parseJsonBody,
} from "@/lib/validation";

interface ExistingUserPacket extends RowDataPacket {
  id: number;
}

const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,100}$/;

export async function POST(request: Request) {
  try {
    const parsed = await parseJsonBody(request);
    if (parsed.error || !parsed.body || typeof parsed.body !== "object") {
      return NextResponse.json(
        { error: parsed.error || "Invalid request payload." },
        { status: 400 }
      );
    }

    const body = parsed.body as {
      username?: unknown;
      password?: unknown;
    };

    const username =
      typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!USERNAME_REGEX.test(username)) {
      return NextResponse.json(
        {
          error:
            "Username must be 3–100 characters and use only letters, numbers, '.', '_', or '-'.",
        },
        { status: 400 }
      );
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "Password must be between 6 and 128 characters." },
        { status: 400 }
      );
    }

    const pool = await initDb();
    const [existing] = await pool.query<ExistingUserPacket[]>(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [username]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Username is already taken." },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(password);
    const [result] = await pool.query<ResultSetHeader>(
      "INSERT INTO users (username, password, role, is_active) VALUES (?, ?, 'manager', TRUE)",
      [username, hashedPassword]
    );

    await logActivity(pool, {
      actor: username,
      action: "AUTH_REGISTER",
      entityType: "auth",
      entityId: result.insertId,
      summary: `Registered new workspace account (manager)`,
    });

    return createAuthResponse(
      {
        id: result.insertId,
        username,
        role: "manager",
      },
      201
    );
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ER_DUP_ENTRY"
    ) {
      return NextResponse.json(
        { error: "Username is already taken." },
        { status: 409 }
      );
    }

    logSanitizedError("POST /api/auth/register", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to create account.") },
      { status: 500 }
    );
  }
}
