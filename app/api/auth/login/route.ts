import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import { initDb, verifyPassword } from "@/lib/db";
import { createAuthResponse } from "@/lib/auth";
import {
  checkLoginRateLimit,
  clearLoginAttempts,
  getClientIdentifier,
  recordFailedLogin,
} from "@/lib/rate-limit";
import type { UserRow } from "@/lib/types";
import {
  getSafeErrorMessage,
  logSanitizedError,
  parseJsonBody,
} from "@/lib/validation";

interface UserPacket extends RowDataPacket, UserRow {}

export async function POST(request: Request) {
  try {
    const clientKey = getClientIdentifier(request);
    const rateLimit = checkLoginRateLimit(clientKey);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many failed login attempts. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimit.retryAfterSeconds),
          },
        }
      );
    }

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

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      );
    }

    const pool = await initDb();
    const [rows] = await pool.query<UserPacket[]>(
      "SELECT id, username, password FROM users WHERE username = ? LIMIT 1",
      [username]
    );

    const user = rows[0];
    if (!user || !(await verifyPassword(password, user.password))) {
      recordFailedLogin(clientKey);
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      );
    }

    clearLoginAttempts(clientKey);
    await logActivity(pool, {
      actor: user.username,
      action: "AUTH_LOGIN",
      entityType: "auth",
      entityId: user.id,
      summary: `Signed in to workspace`,
    });
    return createAuthResponse({
      id: user.id,
      username: user.username,
    });
  } catch (error) {
    logSanitizedError("POST /api/auth/login", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to authenticate user.") },
      { status: 500 }
    );
  }
}
