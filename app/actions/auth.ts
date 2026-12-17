"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  createSession, destroySession, getCtx, getPendingSession, hashPassword, invalidateSessionToken, isPublishedPassword, requireCtx,
  setImpersonation, setSessionStage, STAGE_PATH, verifyPassword,
} from "@/lib/auth";
import { verifyTotp } from "@/lib/totp";
import { fieldLengthError } from "@/lib/text-input";
import { audit } from "@/lib/audit";
import { auditLogin, clientInfo, LOGIN_LIMITS, lockedMinutes, recordFailure, recordSuccess } from "@/lib/login-guard";
import { passwordPolicyError } from "@/lib/password-policy";
import type { ActionResult, Tenant, User } from "@/lib/types";

export type LoginResult = { error?: string; redirectTo?: string } | null;

const INVALID_LOGIN = "Invalid email or password. Please try again.";
const lockMessage = (min: number) =>
  `Too many failed sign-in attempts. For your security, sign-in is paused for ${min} minute${min === 1 ? "" : "s"}. Try again then, or ask a Company Admin or the platform Super Admin to unlock you sooner.`;
/** bcrypt hash of a random throw-away value, compared against for unknown e-mails (equal timing) */
const DUMMY_HASH = "$2b$10$cJWIx6ioEFzHFPzjtoy/IeimV86ea4w8FFCF3Csd1MkovuQwsS3ri";
const lookupUser = (email: string) => db().prepare("SELECT * FROM users WHERE lower(email) = ?").get(email) as User | undefined;

/**
 * Returns the destination instead of calling redirect(): the login form performs a hard
 * navigation to it, so the very next request carries the fresh session cookie and the button
 * can never be left on "Signing in…" by a stalled client-side transition.
 */
export async function loginAction(_: LoginResult, fd: FormData): Promise<LoginResult> {
  const email = String(fd.get("email") || "").trim().toLowerCase().slice(0, 254);
  const password = String(fd.get("password") || "").slice(0, 200);
  if (!email || !password) return { error: INVALID_LOGIN };
  const info = await clientInfo();
  // locked e-mail or IP: refuse before looking at the password, the same way for real and unknown e-mails
  const wait = lockedMinutes(email, info.ip);
  if (wait) {
    auditLogin("auth.login.locked", info, email, lookupUser(email), "attempt while locked");
    return { error: lockMessage(wait) };
  }
  const user = lookupUser(email);
  // unknown e-mail: still run one bcrypt comparison so the response time does not reveal who has an account
  const ok = user ? verifyPassword(user, password) : (verifyPassword({ password_hash: DUMMY_HASH } as User, password), false);
  if (!user || !ok) {
    const nowLocked = recordFailure(email, info.ip);
    auditLogin("auth.login.failure", info, email, user, user ? "wrong password" : "unknown e-mail");
    if (nowLocked) {
      auditLogin("auth.login.locked", info, email, user, `locked for ${LOGIN_LIMITS.lockMinutes} minutes`);
      return { error: lockMessage(LOGIN_LIMITS.lockMinutes) };
    }
    return { error: INVALID_LOGIN };
  }
  if (user.status !== "active") {
    auditLogin("auth.login.failure", info, email, user, "user disabled");
    return { error: "This user is disabled. Contact your company admin." };
  }
  if (user.tenant_id) {
    const t = db().prepare("SELECT status FROM tenants WHERE id = ?").get(user.tenant_id) as Pick<Tenant, "status"> | undefined;
    if (!t || t.status !== "active") {
      auditLogin("auth.login.failure", info, email, user, "company suspended");
      return { error: "Your company workspace is suspended. Contact the platform owner." };
    }
  }
  recordSuccess(email);
  auditLogin("auth.login.success", info, email, user);
  if (user.must_change_password) {
    // new account, admin reset or a published password: nothing else works until they pick their own
    await createSession(user.id, "password");
    return { redirectTo: STAGE_PATH.password };
  }
  if (user.is_super_admin) {
    // the Super Admin always needs a code from their authenticator app as well
    await createSession(user.id, "mfa");
    return { redirectTo: STAGE_PATH.mfa };
  }
  await createSession(user.id);
  return { redirectTo: homeFor(user) };
}

const homeFor = (user: User) => (user.is_super_admin ? "/platform" : "/w");

/**
 * First sign-in (or after an admin reset): the user replaces the password they were given with
 * their own. Their other sessions are closed, and the published demo passwords are never accepted.
 */
export type StepResult = { ok?: string; error?: string; redirectTo?: string } | null;

export async function setNewPasswordAction(_: StepResult, fd: FormData): Promise<StepResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const pending = await getPendingSession("password");
  if (!pending) return { error: "Your sign-in has expired. Please sign in again.", redirectTo: "/login" };
  const next = String(fd.get("next") || "");
  const confirm = String(fd.get("confirm") || "");
  if (next !== confirm) return { error: "The two passwords do not match." };
  const policy = passwordPolicyError(next);
  if (policy) return { error: policy };
  if (isPublishedPassword(next)) return { error: "That password is published in the product documentation. Choose a different one." };
  if (verifyPassword(pending.user, next)) return { error: "Choose a password different from the one you were given." };
  db().prepare("UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?").run(hashPassword(next), pending.user.id);
  db().prepare("DELETE FROM sessions WHERE user_id = ? AND token != ?").run(pending.user.id, pending.token);
  const u = pending.user;
  setSessionStage(pending.token, u.is_super_admin ? "mfa" : null);
  db().prepare(
    `INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES (?, ?, ?, ?, 'user.password.set_first', 'Chose own password at sign-in')`
  ).run(u.is_super_admin ? "platform" : "company", u.tenant_id, u.id, u.email);
  return { ok: "Password set.", redirectTo: u.is_super_admin ? STAGE_PATH.mfa : homeFor(u) };
}

/**
 * Super Admin second step: a 6-digit code from an authenticator app. The first time, the code
 * confirms the app was set up with the secret shown on /mfa. Wrong codes count towards the same
 * lockout as wrong passwords, and a code cannot be used twice.
 */
export async function verifyMfaAction(_: StepResult, fd: FormData): Promise<StepResult> {
  const pending = await getPendingSession("mfa");
  if (!pending) return { error: "Your sign-in has expired. Please sign in again.", redirectTo: "/login" };
  const info = await clientInfo();
  const u = db().prepare("SELECT * FROM users WHERE id = ?").get(pending.user.id) as User;
  const email = u.email.toLowerCase();
  const wait = lockedMinutes(email, info.ip);
  if (wait) return { error: lockMessage(wait) };
  if (!u.mfa_secret) return { error: "Open the setup page again to get your key.", redirectTo: STAGE_PATH.mfa };
  const step = verifyTotp(u.mfa_secret, String(fd.get("code") || ""), u.mfa_last_step ?? null);
  if (step == null) {
    const nowLocked = recordFailure(email, info.ip);
    auditLogin("auth.mfa.failure", info, email, u, "wrong or reused code");
    if (nowLocked) {
      invalidateSessionToken(pending.token);
      auditLogin("auth.login.locked", info, email, u, `locked for ${LOGIN_LIMITS.lockMinutes} minutes after wrong codes`);
      return { error: lockMessage(LOGIN_LIMITS.lockMinutes), redirectTo: "/login" };
    }
    return { error: "That code is not valid. Enter the current 6-digit code from your authenticator app." };
  }
  const enrolling = !u.mfa_enabled;
  db().prepare("UPDATE users SET mfa_enabled = 1, mfa_last_step = ? WHERE id = ?").run(step, u.id);
  recordSuccess(email);
  setSessionStage(pending.token, null);
  if (enrolling) auditLogin("auth.mfa.enrolled", info, email, u);
  auditLogin("auth.mfa.success", info, email, u);
  return { ok: "Verified.", redirectTo: homeFor(u) };
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function exitImpersonationAction() {
  const ctx = await getCtx();
  if (ctx?.isSuper && ctx.impersonating) {
    audit(ctx, "platform", "tenant.inspect.exit", `Exited workspace of ${ctx.tenant!.name}`, { tenantId: ctx.tenant!.id });
    setImpersonation(ctx.token, null);
  }
  redirect("/platform");
}

export async function changeOwnPasswordAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireCtx();
  const current = String(fd.get("current") || "");
  const next = String(fd.get("next") || "");
  if (!verifyPassword(ctx.user, current)) return { error: "Current password is incorrect." };
  const policy = passwordPolicyError(next);
  if (policy) return { error: policy };
  if (isPublishedPassword(next)) return { error: "That password is published in the product documentation. Choose a different one." };
  db().prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(next), ctx.user.id);
  audit(ctx, ctx.isSuper ? "platform" : "company", "user.password.change", "Changed own password", ctx.isSuper ? { tenantId: null } : {});
  return { ok: "Password updated." };
}
