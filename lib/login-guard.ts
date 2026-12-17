import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/**
 * Sign-in protection: counts failed attempts per e-mail address and per client IP in the database
 * (so limits survive restarts and apply across processes), locks temporarily, and records every
 * attempt in the audit log with IP, browser and time.
 */
export const LOGIN_LIMITS = {
  /** failures for one e-mail address before it is locked */
  emailFails: 5,
  /** failures from one IP address (any e-mails) before that IP is blocked */
  ipFails: 20,
  /** the counting window and the lock length, in minutes */
  windowMinutes: 15,
  lockMinutes: 15,
};

export interface ClientInfo { ip: string; userAgent: string }

/**
 * Client address. The app must run behind a reverse proxy (Caddy / nginx) that appends the real
 * address to X-Forwarded-For; the last entry is the one that proxy added. Without a proxy Next.js
 * fills it from the socket. Values a client sends itself sit further left and are ignored.
 */
export async function clientInfo(): Promise<ClientInfo> {
  const h = await headers();
  const xff = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const ip = (xff.at(-1) ?? h.get("x-real-ip") ?? "unknown").replace(/^::ffff:/, "").slice(0, 64);
  return { ip, userAgent: (h.get("user-agent") ?? "").slice(0, 200) };
}

interface Row { key: string; fails: number; window_start: string; locked_until: string | null }

const now = () => Date.now();
const iso = (ms: number) => new Date(ms).toISOString();

function row(key: string): Row | undefined {
  return db().prepare("SELECT * FROM login_attempts WHERE key = ?").get(key) as Row | undefined;
}

/** Minutes left on a lock for this e-mail or IP, or 0 when sign-in may be attempted. */
export function lockedMinutes(email: string, ip: string): number {
  let until = 0;
  for (const k of [`email:${email}`, `ip:${ip}`]) {
    const r = row(k);
    if (r?.locked_until) until = Math.max(until, Date.parse(r.locked_until));
  }
  return until > now() ? Math.ceil((until - now()) / 60000) : 0;
}

/** Counts one failure; returns true when this failure triggered a new lock. */
export function recordFailure(email: string, ip: string): boolean {
  let locked = false;
  for (const [k, max] of [[`email:${email}`, LOGIN_LIMITS.emailFails], [`ip:${ip}`, LOGIN_LIMITS.ipFails]] as const) {
    const r = row(k);
    const t = now();
    const fresh = !r || t - Date.parse(r.window_start) > LOGIN_LIMITS.windowMinutes * 60000;
    const fails = fresh ? 1 : r!.fails + 1;
    const lockUntil = fails >= max ? iso(t + LOGIN_LIMITS.lockMinutes * 60000) : null;
    if (lockUntil && !(r?.locked_until && Date.parse(r.locked_until) > t)) locked = true;
    db().prepare(
      `INSERT INTO login_attempts (key, fails, window_start, locked_until) VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET fails = excluded.fails, window_start = excluded.window_start,
         locked_until = COALESCE(excluded.locked_until, login_attempts.locked_until)`
    ).run(k, fails, fresh ? iso(t) : r!.window_start, lockUntil);
  }
  return locked;
}

/** A correct password clears the e-mail's counter (the IP counter keeps running for its window). */
/** OBS-0413: when this email's sign-in lock ends (ISO), or null if it is not locked. */
export function lockedUntil(email: string): string | null {
  const r = row(`email:${email.toLowerCase()}`);
  return r?.locked_until && Date.parse(r.locked_until) > now() ? r.locked_until : null;
}

/** "2:32 PM" in India time, for "Locked until …" labels. */
export const lockTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).toUpperCase();

/** OBS-0413: an admin password reset lifts the person's sign-in lock at once. Returns true if one was lifted. */
export function clearSignInLock(email: string): boolean {
  const r = db().prepare("DELETE FROM login_attempts WHERE key = ? AND locked_until IS NOT NULL").run(`email:${email.toLowerCase()}`);
  db().prepare("DELETE FROM login_attempts WHERE key = ?").run(`email:${email.toLowerCase()}`);
  return r.changes > 0;
}

export function recordSuccess(email: string) {
  db().prepare("DELETE FROM login_attempts WHERE key = ?").run(`email:${email}`);
}

/** Sign-in entries for the audit log: tenant users in their company log, everyone else in the platform log. */
export function auditLogin(
  action: "auth.login.success" | "auth.login.failure" | "auth.login.locked" | "auth.mfa.failure" | "auth.mfa.success" | "auth.mfa.enrolled",
  info: ClientInfo,
  email: string,
  user: { id: number; tenant_id: number | null } | undefined,
  reason?: string,
) {
  const tenantId = user?.tenant_id ?? null;
  db().prepare(
    `INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(tenantId ? "company" : "platform", tenantId, user?.id ?? null, email.slice(0, 200), action,
    JSON.stringify({ ip: info.ip, browser: info.userAgent, ...(reason ? { reason } : {}) }));
}
