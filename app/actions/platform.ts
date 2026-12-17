"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, tx } from "@/lib/db";
import { hashPassword, requireSuper, setImpersonation, tempPassword } from "@/lib/auth";
import { fieldLengthError } from "@/lib/text-input";
import { audit } from "@/lib/audit";
import { PASSWORD_POLICY_MESSAGE, passwordPolicyError } from "@/lib/password-policy";
import { applyStarterConfig } from "@/lib/tenant-setup";
import { purgeTenant } from "@/lib/retention";
import { planSeatError } from "@/lib/plans";
import { clearSignInLock } from "@/lib/login-guard";
import type { ActionResult, Tenant, User } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
/** Seat limit: a whole number from 1 to 100,000 (returns an error message otherwise). */
const seatLimit = (v: string): number | string => (/^\d{1,6}$/.test(v) && +v >= 1 && +v <= 100000 ? +v : "Seat limit must be a whole number from 1 to 100,000.");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** OBS-0009: retention days: blank = keep until deleted by hand, else a whole number from 1 to 3650. */
const retentionDays = (v: string): number | null | string =>
  v === "" ? null : /^\d{1,4}$/.test(v) && +v >= 1 && +v <= 3650 ? +v : "Delete-after days must be a whole number from 1 to 3,650 (or blank to keep).";

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "company";
}

function activeSeats(tenantId: number) {
  return (db().prepare("SELECT COUNT(*) c FROM users WHERE tenant_id = ? AND status = 'active'").get(tenantId) as { c: number }).c;
}

export async function createTenantAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const name = str(fd, "name");
  const plan = str(fd, "plan_tier") || "Starter";
  const seats = seatLimit(str(fd, "seat_limit") || "1");
  if (typeof seats === "string") return { error: seats };
  { const e = planSeatError(plan, seats); if (e) return { error: e }; }
  const retention = retentionDays(str(fd, "retention_days"));
  if (typeof retention === "string") return { error: retention };
  const adminName = str(fd, "admin_name");
  const adminEmail = str(fd, "admin_email").toLowerCase();
  let pw = str(fd, "admin_password");
  if (!name) return { error: "Company name is required." };
  if (!adminName || !EMAIL_RE.test(adminEmail)) return { error: "A valid Company Admin name and email are required." };
  if (db().prepare("SELECT 1 FROM users WHERE email = ?").get(adminEmail)) return { error: "That email is already in use." };
  if (pw && passwordPolicyError(pw)) return { error: PASSWORD_POLICY_MESSAGE };
  const generated = !pw;
  if (!pw) pw = tempPassword();
  let slug = slugify(name);
  let i = 2;
  while (db().prepare("SELECT 1 FROM tenants WHERE slug = ?").get(slug)) slug = `${slugify(name)}-${i++}`;
  const tenantId = tx(() => {
    const t = db().prepare("INSERT INTO tenants (name, slug, plan_tier, seat_limit, retention_days) VALUES (?, ?, ?, ?, ?)").run(name, slug, plan, seats, retention);
    const id = Number(t.lastInsertRowid);
    applyStarterConfig(id);
    db().prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, must_change_password) VALUES (?, ?, ?, ?, 1, 1)")
      .run(id, adminEmail, adminName, hashPassword(pw));
    return id;
  });
  audit(ctx, "platform", "tenant.create", { name, plan, seats, retention_days: retention, admin: adminEmail }, { tenantId });
  revalidatePath("/platform");
  return { ok: `Created ${name}. Company Admin: ${adminEmail}${generated ? ` / temporary password: ${pw}` : ""}` };
}

export async function updateTenantAction(tenantId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant | undefined;
  if (!t) return { error: "Company not found." };
  const name = str(fd, "name") || t.name;
  const plan = str(fd, "plan_tier") || t.plan_tier;
  const seats = str(fd, "seat_limit") ? seatLimit(str(fd, "seat_limit")) : t.seat_limit;
  if (typeof seats === "string") return { error: seats };
  // OBS-0007: seats must fit the tier (checked when either changes, so an old company can still be renamed)
  if (plan !== t.plan_tier || seats !== t.seat_limit) { const e = planSeatError(plan, seats); if (e) return { error: e }; }
  const retention = fd.has("retention_days") ? retentionDays(str(fd, "retention_days")) : t.retention_days;
  if (typeof retention === "string") return { error: retention };
  db().prepare("UPDATE tenants SET name = ?, plan_tier = ?, seat_limit = ?, retention_days = ? WHERE id = ?").run(name, plan, seats, retention, tenantId);
  audit(ctx, "platform", "tenant.update", {
    from: { name: t.name, plan: t.plan_tier, seats: t.seat_limit, retention_days: t.retention_days },
    to: { name, plan, seats, retention_days: retention },
  }, { tenantId });
  revalidatePath("/platform", "layout");
  // a downgrade is allowed even below the seats in use (downsizing); say what it means
  const used = activeSeats(tenantId);
  if (used > seats) return { ok: `Saved. ${used} users are active but the limit is now ${seats}: no one new can be added or re-enabled until enough are disabled or deleted.` };
  return { ok: "Saved." };
}

export async function setTenantStatusAction(tenantId: number, status: "active" | "suspended") {
  const ctx = await requireSuper();
  // OBS-0009: the retention clock starts at suspension and stops on reactivation
  db().prepare("UPDATE tenants SET status = ?, suspended_at = CASE WHEN ? = 'suspended' THEN COALESCE(suspended_at, datetime('now')) ELSE NULL END WHERE id = ?")
    .run(status, status, tenantId);
  if (status === "suspended") {
    // kill live sessions of that tenant's users
    db().prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE tenant_id = ?)").run(tenantId);
  }
  audit(ctx, "platform", status === "active" ? "tenant.activate" : "tenant.suspend", "", { tenantId });
  revalidatePath("/platform", "layout");
}

export async function createCompanyAdminAction(tenantId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  if (!name || !EMAIL_RE.test(email)) return { error: "Name and a valid email are required." };
  if (db().prepare("SELECT 1 FROM users WHERE email = ?").get(email)) return { error: "That email is already in use." };
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant;
  if (activeSeats(tenantId) >= t.seat_limit) return { error: `Seat limit reached (${t.seat_limit}). Raise the limit first.` };
  const pw = tempPassword();
  db().prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, must_change_password) VALUES (?, ?, ?, ?, 1, 1)").run(tenantId, email, name, hashPassword(pw));
  audit(ctx, "platform", "company_admin.create", { email }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: `Company Admin created: ${email} / temporary password: ${pw}` };
}

function tenantUser(tenantId: number, userId: number) {
  const u = db().prepare("SELECT * FROM users WHERE id = ? AND tenant_id = ?").get(userId, tenantId) as User | undefined;
  if (!u) throw new Error("User not found in this company.");
  return u;
}

export async function setCompanyAdminFlagAction(tenantId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const userId = Number(fd.get("user_id"));
  const on = fd.get("on") === "1";
  const u = tenantUser(tenantId, userId);
  db().prepare("UPDATE users SET is_company_admin = ? WHERE id = ?").run(on ? 1 : 0, userId);
  audit(ctx, "platform", on ? "company_admin.assign" : "company_admin.revoke", { email: u.email }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: `${u.email} ${on ? "is now a Company Admin" : "is no longer a Company Admin"}.` };
}

export async function platformSetUserStatusAction(tenantId: number, userId: number, status: "active" | "disabled", _: ActionResult): Promise<ActionResult> {
  const ctx = await requireSuper();
  const u = tenantUser(tenantId, userId);
  if (status === "active") {
    const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant;
    if (u.status !== "active" && activeSeats(tenantId) >= t.seat_limit) return { error: `Seat limit reached (${t.seat_limit}).` };
  } else {
    db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  }
  db().prepare("UPDATE users SET status = ? WHERE id = ?").run(status, userId);
  audit(ctx, "platform", status === "active" ? "user.enable" : "user.disable", { email: u.email }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: `${u.email} ${status === "active" ? "enabled" : "disabled"}.` };
}

/** OBS-0007: the Super Admin corrects a Company Admin's name or sign-in email. */
export async function platformUpdateUserAction(tenantId: number, userId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  let u: User;
  try { u = tenantUser(tenantId, userId); } catch (e) { return { error: (e as Error).message }; }
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  if (!name || !EMAIL_RE.test(email)) return { error: "Name and a valid email are required." };
  if (name === u.name && email === u.email.toLowerCase()) return { ok: "Nothing changed." };
  if (email !== u.email.toLowerCase() && db().prepare("SELECT 1 FROM users WHERE email = ? AND id != ?").get(email, userId)) {
    return { error: "That email is already used by another user." };
  }
  db().prepare("UPDATE users SET name = ?, email = ? WHERE id = ?").run(name, email, userId);
  // a new sign-in email: end the old sessions so the person signs in again with the new one
  if (email !== u.email.toLowerCase()) db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  audit(ctx, "platform", "company_admin.update", { from: { name: u.name, email: u.email }, to: { name, email } }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: email !== u.email.toLowerCase() ? `Saved. ${name} now signs in with ${email}.` : "Saved." };
}

export async function platformResetPasswordAction(tenantId: number, userId: number, _: ActionResult): Promise<ActionResult> {
  const ctx = await requireSuper();
  const u = tenantUser(tenantId, userId);
  const pw = tempPassword();
  db().prepare("UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?").run(hashPassword(pw), userId);
  db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  const unlocked = clearSignInLock(u.email);
  audit(ctx, "platform", "company_admin.reset_password", { email: u.email, sign_in_lock_lifted: unlocked }, { tenantId });
  return { ok: `Temporary password for ${u.email}: ${pw}${unlocked ? " (their sign-in lock is lifted: they can sign in now)" : ""}` };
}

export async function inspectTenantAction(tenantId: number) {
  const ctx = await requireSuper();
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant | undefined;
  if (!t) return;
  setImpersonation(ctx.token, tenantId);
  audit(ctx, "platform", "tenant.inspect.start", `Inspecting workspace of ${t.name}`, { tenantId });
  redirect("/w");
}

export async function updatePlatformSettingsAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const brand = str(fd, "brand_name");
  const domain = str(fd, "brand_domain").toLowerCase();
  const email = str(fd, "email").toLowerCase();
  const name = str(fd, "name");
  if (!brand || !domain) return { error: "Brand name and domain are required." };
  if (!EMAIL_RE.test(email)) return { error: "Super Admin email is invalid." };
  const clash = db().prepare("SELECT 1 FROM users WHERE email = ? AND id != ?").get(email, ctx.user.id);
  if (clash) return { error: "That email belongs to another user." };
  const before = db().prepare("SELECT brand_name, brand_domain FROM platform_settings WHERE id = 1").get();
  db().prepare("UPDATE platform_settings SET brand_name = ?, brand_domain = ? WHERE id = 1").run(brand, domain);
  db().prepare("UPDATE users SET email = ?, name = ? WHERE id = ?").run(email, name || ctx.user.name, ctx.user.id);
  audit(ctx, "platform", "platform.settings.update", { before, after: { brand_name: brand, brand_domain: domain, superadmin_email: email } }, { tenantId: null });
  revalidatePath("/", "layout");
  return { ok: "Platform settings saved." };
}

/** OBS-0009: the Super Admin deletes a company and all its data now (backup first; type the name to confirm). */
export async function deleteTenantNowAction(tenantId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireSuper();
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant | undefined;
  if (!t) return { error: "Company not found." };
  if (str(fd, "confirm_name") !== t.name) return { error: `Type the company name exactly (${t.name}) to confirm.` };
  const r = purgeTenant(tenantId, { id: ctx.user.id, email: ctx.user.email }, "manual");
  if (!r.ok) return { error: r.error };
  revalidatePath("/platform", "layout");
  redirect(`/platform?deleted=${encodeURIComponent(t.name)}`);
}

/** OBS-0413: the Super Admin lifts a Company Admin's (or any company user's) 15-minute sign-in lock. */
export async function platformUnlockUserAction(tenantId: number, userId: number, _: ActionResult): Promise<ActionResult> {
  const ctx = await requireSuper();
  let u: User;
  try { u = tenantUser(tenantId, userId); } catch (e) { return { error: (e as Error).message }; }
  const lifted = clearSignInLock(u.email);
  if (lifted) audit(ctx, "platform", "user.unlock", { email: u.email }, { tenantId });
  revalidatePath(`/platform/tenants/${tenantId}`);
  return { ok: lifted ? `${u.name} can sign in again.` : `${u.name} was not locked.` };
}
