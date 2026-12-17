"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireTenant, type TenantCtx } from "@/lib/auth";
import { canSeeAccount } from "@/lib/scope";
import { audit } from "@/lib/audit";
import { addDays, todayIn } from "@/lib/dates";
import { fieldLengthError } from "@/lib/text-input";
import { ALERT_NOTES_MAX, RESOLUTION_TYPES, SUPPRESS_MAX_DAYS, SUPPRESS_REASONS, type Alert, type AlertStatus } from "@/lib/alert-shared";
import type { ActionResult } from "@/lib/types";

const str = (fd: FormData | undefined, k: string) => String(fd?.get(k) ?? "").trim();
const LIMITS = { notes: ALERT_NOTES_MAX };

/** The alert, only when it is in the user's company AND on an account the user can see. */
function load(ctx: TenantCtx, id: number): Alert | null {
  if (!Number.isInteger(id)) return null;
  const a = db().prepare("SELECT * FROM alerts WHERE id = ? AND tenant_id = ?").get(id, ctx.tenant.id) as Alert | undefined;
  return a && canSeeAccount(ctx, a.account_id) ? a : null;
}

function done(ctx: TenantCtx, a: Alert, action: string, details: Record<string, unknown>, ok: string): ActionResult {
  audit(ctx, "company", action, { alert: a.id, rule: a.rule_name, ...details }, { accountId: a.account_id });
  revalidatePath("/w", "layout");
  return { ok };
}

const wrongState = (a: Alert, allowed: AlertStatus[]) => !allowed.includes(a.status);

export async function acknowledgeAlertAction(id: number, _: ActionResult, _fd?: FormData): Promise<ActionResult> {
  const ctx = await requireTenant();
  const a = load(ctx, id);
  if (!a) return { error: "Alert not found." };
  if (wrongState(a, ["open"])) return { error: `This alert is ${a.status}; only an open alert can be acknowledged.` };
  db().prepare("UPDATE alerts SET status = 'acknowledged', acknowledged_at = datetime('now'), acknowledged_by = ?, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?")
    .run(ctx.user.id, a.id, ctx.tenant.id);
  return done(ctx, a, "alert.acknowledge", {}, "Acknowledged.");
}

export async function resolveAlertAction(id: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd, LIMITS); if (tooLong) return { error: tooLong }; }
  const ctx = await requireTenant();
  const a = load(ctx, id);
  if (!a) return { error: "Alert not found." };
  if (wrongState(a, ["open", "acknowledged", "suppressed"])) return { error: `This alert is already ${a.status}.` };
  const type = str(fd, "resolution_type"), notes = str(fd, "notes");
  if (!(RESOLUTION_TYPES as readonly string[]).includes(type)) return { error: "Choose how the alert was resolved." };
  if (!notes) return { error: "Add a note: what was done, or why it is closed." };
  db().prepare(
    `UPDATE alerts SET status = 'resolved', resolved_at = datetime('now'), resolved_by = ?, resolution_type = ?, resolution_notes = ?,
       auto_closed = 0, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?`
  ).run(ctx.user.id, type, notes, a.id, ctx.tenant.id);
  return done(ctx, a, "alert.resolve", { resolution: type, notes }, `Resolved (${type}).`);
}

export async function suppressAlertAction(id: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd, LIMITS); if (tooLong) return { error: tooLong }; }
  const ctx = await requireTenant();
  const a = load(ctx, id);
  if (!a) return { error: "Alert not found." };
  if (wrongState(a, ["open", "acknowledged"])) return { error: `This alert is ${a.status}; only an open or acknowledged alert can be suppressed.` };
  const reason = str(fd, "reason"), notes = str(fd, "notes"), until = str(fd, "until");
  if (!(SUPPRESS_REASONS as readonly string[]).includes(reason)) return { error: "Choose a reason for suppressing." };
  if (!notes) return { error: "Add a note explaining the suppression." };
  const today = todayIn();
  if (until && (!/^\d{4}-\d{2}-\d{2}$/.test(until) || until < today || until > addDays(today, SUPPRESS_MAX_DAYS)))
    return { error: `"Suppress until" must be a date from today up to ${SUPPRESS_MAX_DAYS} days ahead, or left empty (until the rule stops firing).` };
  db().prepare(
    `UPDATE alerts SET status = 'suppressed', suppressed_at = datetime('now'), suppressed_by = ?, suppression_reason = ?, suppression_notes = ?,
       suppressed_until = ?, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?`
  ).run(ctx.user.id, reason, notes, until || null, a.id, ctx.tenant.id);
  return done(ctx, a, "alert.suppress", { reason, notes, until: until || "until it clears" }, until ? `Suppressed until ${until}.` : "Suppressed until the rule stops firing.");
}

export async function reopenAlertAction(id: number, _: ActionResult, _fd?: FormData): Promise<ActionResult> {
  const ctx = await requireTenant();
  const a = load(ctx, id);
  if (!a) return { error: "Alert not found." };
  if (wrongState(a, ["resolved", "suppressed"])) return { error: `This alert is already ${a.status}.` };
  if (a.rule_id != null && db().prepare("SELECT 1 FROM alerts WHERE account_id = ? AND rule_id = ? AND status IN ('open','acknowledged') AND id != ?").get(a.account_id, a.rule_id, a.id))
    return { error: "A newer alert for this rule is already open on this account." };
  db().prepare("UPDATE alerts SET status = 'open', acknowledged_at = NULL, acknowledged_by = NULL, auto_closed = 0, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?")
    .run(a.id, ctx.tenant.id);
  return done(ctx, a, "alert.reopen", { was: a.status }, "Reopened.");
}
