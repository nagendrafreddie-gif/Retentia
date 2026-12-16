import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { invalidateSessionToken } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_EXPIRED_LOGIN_URL, SESSION_MARKER_COOKIE } from "@/lib/session-config";

export const dynamic = "force-dynamic";

/** Clears an expired/invalid session (DB row, impersonation state, cookies) and shows the login banner. */
export async function GET(request: NextRequest) {
  const jar = await cookies();
  invalidateSessionToken(jar.get(SESSION_COOKIE)?.value);
  const res = NextResponse.redirect(new URL(SESSION_EXPIRED_LOGIN_URL, request.url), 303);
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(SESSION_MARKER_COOKIE);
  return res;
}
