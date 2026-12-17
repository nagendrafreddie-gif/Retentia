import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { BCRYPT_COST, db, PUBLISHED_PASSWORDS } from "./db";
import {
  LOGIN_PATH, SESSION_COOKIE, SESSION_EXPIRED_PATH, SESSION_MARKER_COOKIE, SESSION_TTL_SECONDS,
  markerCookieOptions, sessionCookieOptions,
} from "./session-config";
import { isStrongPassword } from "./password-policy";
import { ensureDailyRenewalCountdown } from "./renewal-sync";
import { ensureFreshScores } from "./scoring";
import type { Tenant, User } from "./types";

/** NULL = fully signed in; otherwise the step the user must finish before anything else works. */
export type SessionStage = "password" | "mfa" | null;

interface SessionRow {
  token: string;
  user_id: number;
  impersonate_tenant_id: number | null;
  expires_at: string;
  last_activity: string | null;
  stage: SessionStage;
}

/** Where a session in each stage is sent. */
export const STAGE_PATH = { password: "/set-password", mfa: "/mfa" } as const;

function expiryFrom(now: number) {
  return new Date(now + SESSION_TTL_SECONDS * 1000).toISOString();
}

export async function createSession(userId: number, stage: SessionStage = null) {
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  // opportunistic cleanup of lapsed sessions
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date(now).toISOString());
  db().prepare("INSERT INTO sessions (token, user_id, expires_at, last_activity, stage) VALUES (?, ?, ?, ?, ?)")
    .run(token, userId, expiryFrom(now), new Date(now).toISOString(), stage);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, sessionCookieOptions());
  jar.set(SESSION_MARKER_COOKIE, "1", markerCookieOptions());
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE token = ?").run(token);
  jar.delete(SESSION_COOKIE);
  jar.delete(SESSION_MARKER_COOKIE);
}

/** Deletes the server-side session row (and with it any impersonation state). */
export function invalidateSessionToken(token: string | undefined) {
  if (token) db().prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function verifyPassword(user: User, password: string) {
  return bcrypt.compareSync(password, user.password_hash);
}
export function hashPassword(pw: string) {
  return bcrypt.hashSync(pw, BCRYPT_COST);
}
/** True for a password that was ever published in docs or seed scripts (never allowed again). */
export function isPublishedPassword(pw: string) {
  return PUBLISHED_PASSWORDS.includes(pw);
}
/** Generated temporary passwords always satisfy the password policy (upper, number, special, 13 chars). */
export function tempPassword() {
  const pw = "Tmp-" + crypto.randomBytes(5).toString("base64url") + "9!";
  if (!isStrongPassword(pw)) throw new Error("Generated password violates the password policy");
  return pw;
}

export interface Ctx {
  user: User;
  token: string;
  isSuper: boolean;
  /** effective tenant (own tenant, or the one a super admin is inspecting) */
  tenant: Tenant | null;
  impersonating: boolean;
  /** company-admin powers inside the effective tenant */
  isAdmin: boolean;
  /** ISO time of this request's activity (sliding window start) */
  lastActivity: string;
  /** ISO time the session lapses without further activity */
  expiresAt: string;
}

/** The live session row and its user for the request's cookie, sliding the 10-minute window. Any stage. */
async function liveSession(): Promise<{ s: SessionRow; user: User; lastActivity: string; expiresAt: string } | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = db().prepare("SELECT * FROM sessions WHERE token = ?").get(token) as SessionRow | undefined;
  if (!s) return null;
  const now = Date.now();
  const last = Date.parse(s.last_activity ?? "") || 0;
  if (Date.parse(s.expires_at) <= now || now - last > SESSION_TTL_SECONDS * 1000) {
    invalidateSessionToken(token); // inactive > 10 min: kill it, impersonation included
    return null;
  }
  const user = db().prepare("SELECT * FROM users WHERE id = ?").get(s.user_id) as User | undefined;
  if (!user || user.status !== "active") return null;
  // slide the 10-minute window (the cookie maxAge is slid in proxy.ts)
  const lastActivity = new Date(now).toISOString();
  const expiresAt = expiryFrom(now);
  db().prepare("UPDATE sessions SET last_activity = ?, expires_at = ? WHERE token = ?").run(lastActivity, expiresAt, token);
  return { s, user, lastActivity, expiresAt };
}

/**
 * A signed-in session that still has a step to finish (new password, Super Admin code).
 * Only the pages and actions for that step use it; everything else treats the user as signed out.
 */
export async function getPendingSession(stage: Exclude<SessionStage, null>): Promise<{ token: string; user: User } | null> {
  const live = await liveSession();
  if (!live || live.s.stage !== stage) return null;
  return { token: live.s.token, user: live.user };
}

/** Moves a staged session on to the next step (or to fully signed in with null). */
export function setSessionStage(token: string, stage: SessionStage) {
  db().prepare("UPDATE sessions SET stage = ? WHERE token = ?").run(stage, token);
}

export async function getCtx(): Promise<Ctx | null> {
  const live = await liveSession();
  if (!live || live.s.stage) return null; // half-way through sign-in: no access to anything yet
  const { s, user, lastActivity, expiresAt } = live;
  const token = s.token;
  const isSuper = !!user.is_super_admin;
  let tenant: Tenant | null = null;
  let impersonating = false;
  if (isSuper && s.impersonate_tenant_id) {
    tenant = db().prepare("SELECT * FROM tenants WHERE id = ?").get(s.impersonate_tenant_id) as Tenant | null;
    impersonating = !!tenant;
  } else if (user.tenant_id) {
    tenant = db().prepare("SELECT * FROM tenants WHERE id = ?").get(user.tenant_id) as Tenant | null;
    if (!tenant || tenant.status !== "active") return null; // suspended tenants are locked out
  }
  if (tenant) ensureDailyRenewalCountdown(tenant.id); // first request of the India day counts renewals down
  if (tenant) await ensureFreshScores(tenant.id); // daily (and after a scoring change): rescore, re-check alerts
  return {
    user, token, isSuper, tenant, impersonating,
    isAdmin: impersonating || (!isSuper && !!user.is_company_admin),
    lastActivity, expiresAt,
  };
}

/**
 * Sends an unauthenticated request to the right place: a user who had a session (cookie or
 * sign-in marker still present) goes through /session-expired, which clears cookies and the
 * server-side session, then lands on /login?reason=session_expired. Anyone else gets /login.
 */
export async function redirectToLogin(): Promise<never> {
  const jar = await cookies();
  if (jar.get(SESSION_COOKIE) || jar.get(SESSION_MARKER_COOKIE)) redirect(SESSION_EXPIRED_PATH);
  redirect(LOGIN_PATH);
}

export async function requireCtx(): Promise<Ctx> {
  const ctx = await getCtx();
  if (!ctx) {
    // half-way through sign-in: finish that step instead of being treated as signed out
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    const row = token ? (db().prepare("SELECT stage FROM sessions WHERE token = ?").get(token) as { stage: SessionStage } | undefined) : undefined;
    if (row?.stage) redirect(STAGE_PATH[row.stage]);
    return redirectToLogin();
  }
  return ctx;
}

export async function requireSuper(): Promise<Ctx> {
  const ctx = await requireCtx();
  if (!ctx.isSuper) redirect("/w");
  return ctx;
}

export type TenantCtx = Ctx & { tenant: Tenant };

export async function requireTenant(): Promise<TenantCtx> {
  const ctx = await requireCtx();
  if (!ctx.tenant) {
    if (ctx.isSuper) redirect("/platform");
    return redirectToLogin();
  }
  return ctx as TenantCtx;
}

export async function requireTenantAdmin(): Promise<TenantCtx> {
  const ctx = await requireTenant();
  if (!ctx.isAdmin) redirect("/w");
  return ctx;
}

export function setImpersonation(token: string, tenantId: number | null) {
  db().prepare("UPDATE sessions SET impersonate_tenant_id = ? WHERE token = ?").run(tenantId, token);
}
