// Shared session constants. No server-only imports: used by proxy.ts as well as lib/auth.ts.

/** httpOnly cookie holding the opaque session token. */
export const SESSION_COOKIE = "retentia_session";
/**
 * Browser-session marker (no maxAge) set at sign-in and cleared at sign-out. When the session
 * cookie has lapsed but this marker is still present, the user was signed in and timed out,
 * so we show the "session expired" banner instead of a plain login page.
 */
export const SESSION_MARKER_COOKIE = "retentia_signed_in";

/** Sliding inactivity window: 10 minutes. */
export const SESSION_TTL_SECONDS = 600;

export const LOGIN_PATH = "/login";
export const SESSION_EXPIRED_PATH = "/session-expired";
export const SESSION_EXPIRED_LOGIN_URL = "/login?reason=session_expired";

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function markerCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
