// Next.js 16 renamed the `middleware.ts` convention to `proxy.ts`; this is the app's request gate.
// - No session cookie  -> /login (or /session-expired when the user had signed in this browser session)
// - Session cookie     -> pass through and slide the cookie's 10-minute maxAge
// Authoritative validation (DB row, last_activity, impersonation) happens in lib/auth.ts getCtx().
import { NextResponse, type NextRequest } from "next/server";
import {
  LOGIN_PATH, SESSION_COOKIE, SESSION_EXPIRED_PATH, SESSION_MARKER_COOKIE, sessionCookieOptions,
} from "./lib/session-config";

const PUBLIC_PATHS = [LOGIN_PATH, SESSION_EXPIRED_PATH];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isAction = request.headers.has("next-action");
  // Server Action POSTs and API routes answer for themselves (actions redirect, APIs return 401).
  const selfGuarded = isAction || pathname.startsWith("/api/");

  if (!token && !isPublic && !selfGuarded) {
    const hadSession = request.cookies.has(SESSION_MARKER_COOKIE);
    return NextResponse.redirect(new URL(hadSession ? SESSION_EXPIRED_PATH : LOGIN_PATH, request.url));
  }

  const res = NextResponse.next();
  // Sliding window: every active request pushes the cookie expiry out another 10 minutes.
  // Not on public pages or Server Actions: those may be setting or clearing the cookie themselves
  // (sign-in, sign-out, session-expired), and the action's own getCtx() slides the DB record.
  if (token && !isPublic && !isAction) res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}

export const config = {
  matcher: [
    // everything except Next internals and static files
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|css|js|map|txt|xml|woff2?)$).*)",
  ],
};
