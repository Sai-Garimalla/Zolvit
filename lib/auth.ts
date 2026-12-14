import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { initDb } from "./db";
import type { AuthUser } from "./types";

export const SESSION_COOKIE_NAME = "auth_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: number;
  username: string;
  jti: string;
  exp: number;
}

interface RevokedRow extends RowDataPacket {
  jti: string;
}

const globalForAuth = globalThis as typeof globalThis & {
  __revokedSessions?: Map<string, number>;
};

function getRevokedStore(): Map<string, number> {
  if (!globalForAuth.__revokedSessions) {
    globalForAuth.__revokedSessions = new Map<string, number>();
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (globalForAuth.__revokedSessions.size > 500) {
    for (const [jti, exp] of globalForAuth.__revokedSessions.entries()) {
      if (exp <= nowSec) {
        globalForAuth.__revokedSessions.delete(jti);
      }
    }
  }
  return globalForAuth.__revokedSessions;
}

function getSessionSecret(): string {
  if (process.env.AUTH_SECRET) {
    return process.env.AUTH_SECRET;
  }

  const fallbackSeed = [
    process.env.DB_HOST || "localhost",
    process.env.DB_USER || "root",
    process.env.DB_NAME || "app",
    process.env.DB_PASSWORD || "dev-secret",
  ].join(":");

  return crypto
    .createHash("sha256")
    .update(`mysql-dashboard-session:${fallbackSeed}`)
    .digest("hex");
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(userId: number, username: string): string {
  const payload: SessionPayload = {
    userId,
    username,
    jti: crypto.randomUUID(),
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = signPayload(encodedPayload);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as SessionPayload;

    if (
      typeof decoded.userId !== "number" ||
      typeof decoded.username !== "string" ||
      typeof decoded.jti !== "string" ||
      typeof decoded.exp !== "number"
    ) {
      return null;
    }

    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export async function revokeSessionToken(
  token: string | undefined
): Promise<void> {
  const session = verifySessionToken(token);
  if (!session) return;

  getRevokedStore().set(session.jti, session.exp);

  try {
    const pool = await initDb();
    await pool.query(
      "INSERT IGNORE INTO revoked_sessions (jti, expires_at) VALUES (?, ?)",
      [session.jti, session.exp]
    );
    await pool.query("DELETE FROM revoked_sessions WHERE expires_at < ?", [
      Math.floor(Date.now() / 1000),
    ]);
  } catch {
    // In-memory revocation remains active for this instance
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) return null;

  const revokedStore = getRevokedStore();
  if (revokedStore.has(session.jti)) {
    return null;
  }

  try {
    const pool = await initDb();
    const [rows] = await pool.query<RevokedRow[]>(
      "SELECT jti FROM revoked_sessions WHERE jti = ? LIMIT 1",
      [session.jti]
    );
    if (rows.length > 0) {
      revokedStore.set(session.jti, session.exp);
      return null;
    }
  } catch {
    return null;
  }

  return session;
}

export function getSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

/** Builds a JSON response containing the authenticated user and sets the signed session cookie. */
export function createAuthResponse(user: AuthUser, status = 200): NextResponse {
  const token = createSessionToken(user.id, user.username);
  const response = NextResponse.json({ user }, { status });
  response.cookies.set({
    ...getSessionCookieOptions(),
    value: token,
  });
  return response;
}
