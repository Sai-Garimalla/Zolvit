import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getSessionCookieOptions,
  revokeSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  await revokeSessionToken(token);

  const response = NextResponse.json({ success: true });
  response.cookies.set({
    ...getSessionCookieOptions(0),
    value: "",
  });
  return response;
}
