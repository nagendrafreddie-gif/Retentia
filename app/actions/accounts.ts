"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, tx } from "@/lib/db";
import { requireTenant, requireTenantAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { assignableOwners, canManageAccounts, canSeeAccount } from "@/lib/scope";
import { canEditMetric, tenantMetrics, writeMetricValue } from "@/lib/accounts";
import { recalcAccount, rescoreMessage, rescoreTenant } from "@/lib/scoring";
import { renewalDrivenDate, syncRenewalCountdown } from "@/lib/renewal-sync";
import { RENEWAL_DRIVEN_MSG } from "@/lib/renewal";
import type { Account, ActionResult } from "@/lib/types";
import { assertValidParent, type ParentRef } from "@/lib/hierarchy";
import { cleanLabel } from "@/lib/hierarchy-shared";
import { fieldLengthError, formulaError } from "@/lib/text-input";
import { parseCalendarDate } from "@/lib/dates";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const accName = (t: number, id: number) => (db().prepare("SELECT name FROM accounts WHERE id = ? AND tenant_id = ?").get(id, t) as { name: string } | undefined)?.name ?? `#${id}`;

function nm(table: "users" | "business_units", id: number | null) {
  if (id == null) return "—";
  return (db().prepare(`SELECT name FROM ${table} WHERE id = ?`).get(id) as { name: string } | undefined)?.name ?? `#${id}`;
}

/** Renewal date as a calendar date (never through local time, which saved dates a day early in India). */
function normDate(s: string): string | null {
  if (!s) return null;
  const r = parseCalendarDate(s);
  if ("error" in r) throw new Error(`Renewal date: ${r.error}.`);
  return r.date;
}

/** Create (accountId = null) or edit an account incl. metric values. */
export async function saveAccountAction(accountId: number | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenant();
  const t = ctx.tenant.id;
  const manage = canManageAccounts(ctx);
  let existing: Account | undefined;
  if (accountId) {
    existing = db().prepare("SELECT * FROM accounts WHERE id = ? AND tenant_id = ?").get(accountId, t) as Account | undefined;
    if (!existing || !canSeeAccount(ctx, accountId)) return { error: "Account not found." };
  } else if (!manage) {
    return { error: "Only Company Admins and people leaders can create accounts." };
  }
  const changes: string[] = [];
  const cascaded: { id: number; name: string }[] = [];
  let id = accountId ?? 0;
  try {
    tx(() => {
      if (manage) {
        const name = str(fd, "name");
        if (!name) throw new Error("Account name is required.");
        if (name !== existing?.name) { const fe = formulaError("Account name", name); if (fe) throw new Error(fe + "."); }
        // ---- customer Parent / Child hierarchy (only when the form carries it) ----
        let parentId = existing?.parent_account_id ?? null;
        let dimension = existing?.child_dimension_type ?? null;
        let segment = existing?.child_segment_label ?? null;
        let parent: ParentRef | null = null;
        if (fd.has("hierarchy_role")) {
          const role = str(fd, "hierarchy_role");
          if (role === "child") {
            const pRaw = str(fd, "parent_account_id");
            if (!pRaw) throw new Error("Choose the Parent account for this Child account.");
            parentId = Number(pRaw);
            if (parentId !== existing?.parent_account_id && !canSeeAccount(ctx, parentId)) throw new Error("Parent account not found in this company.");
            segment = cleanLabel(fd.get("child_segment_label"));
            if (segment && segment !== existing?.child_segment_label) { const fe = formulaError("Child segment", segment); if (fe) throw new Error(fe + "."); }
            dimension = null;
          } else {
            parentId = null;
            segment = null;
            dimension = cleanLabel(fd.get("child_dimension_type"), 40);
          }
        }
        parent = assertValidParent(t, existing?.id ?? null, parentId);

        const ownerRaw = str(fd, "owner_id");
        const ownerId = ownerRaw ? Number(ownerRaw) : null;
        // a Child may keep the CSM inherited from its Parent even if that person is outside the actor's team
        if (ownerId !== null && !assignableOwners(ctx).some((o) => o.id === ownerId) && ownerId !== existing?.owner_id && ownerId !== parent?.owner_id)
          throw new Error("You can only assign owners within your team.");
        if (ownerId !== null && !db().prepare("SELECT 1 FROM users WHERE id = ? AND tenant_id = ?").get(ownerId, t)) throw new Error("Invalid owner.");
        const buRaw = str(fd, "bu_id");
        const buId = buRaw ? Number(buRaw) : null;
        if (buId !== null && !db().prepare("SELECT 1 FROM business_units WHERE id = ? AND tenant_id = ?").get(buId, t)) throw new Error("Invalid business unit.");
        const renewal = normDate(str(fd, "renewal_date"));
        const dup = db().prepare("SELECT id FROM accounts WHERE tenant_id = ? AND name = ? AND id != ?").get(t, name, id) as { id: number } | undefined;
        if (dup) throw new Error(`An account named "${name}" already exists.`);
        if (!existing) {
          id = Number(db().prepare(
            "INSERT INTO accounts (tenant_id, name, owner_id, bu_id, renewal_date, parent_account_id, child_dimension_type, child_segment_label) VALUES (?,?,?,?,?,?,?,?)"
          ).run(t, name, ownerId, buId, renewal, parentId, dimension, segment).lastInsertRowid);
          changes.push(parent
            ? `Created as Child of ${parent.name}${segment ? ` (${segment})` : ""}; CSM ${nm("users", ownerId)}${ownerId === parent.owner_id ? " (inherited from Parent)" : " (exception to Parent CSM)"}`
            : `Created account`);
        } else {
          db().prepare(
            `UPDATE accounts SET name = ?, owner_id = ?, bu_id = ?, renewal_date = ?, parent_account_id = ?, child_dimension_type = ?, child_segment_label = ?,
             updated_at = datetime('now') WHERE id = ? AND tenant_id = ?`
          ).run(name, ownerId, buId, renewal, parentId, dimension, segment, id, t);
          if (existing.name !== name) changes.push(`Name: ${existing.name} → ${name}`);
          if (existing.owner_id !== ownerId) changes.push(`Owner: ${nm("users", existing.owner_id)} → ${nm("users", ownerId)}`);
          if (existing.bu_id !== buId) changes.push(`Internal Business Unit: ${nm("business_units", existing.bu_id)} → ${nm("business_units", buId)}`);
          if (existing.renewal_date !== renewal) changes.push(`Renewal date: ${existing.renewal_date ?? "—"} → ${renewal ?? "—"}`);
          if (existing.parent_account_id !== parentId)
            changes.push(`Parent account: ${existing.parent_account_id ? accName(t, existing.parent_account_id) : "— (top-level)"} → ${parent ? parent.name : "— (top-level)"}`);
          if ((existing.child_segment_label ?? null) !== segment) changes.push(`Child segment: ${existing.child_segment_label ?? "—"} → ${segment ?? "—"}`);
          if ((existing.child_dimension_type ?? null) !== dimension) changes.push(`Children categorized by: ${existing.child_dimension_type ?? "—"} → ${dimension ?? "—"}`);
          // Parent CSM reassigned: optionally carry children that shared the old CSM; exception CSMs are left alone
          if (existing.owner_id !== ownerId && str(fd, "cascade_children") === "1") {
            const kids = db().prepare("SELECT id, name FROM accounts WHERE tenant_id = ? AND parent_account_id = ? AND owner_id IS ?")
              .all(t, id, existing.owner_id) as { id: number; name: string }[];
            for (const k of kids) {
              db().prepare("UPDATE accounts SET owner_id = ?, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?").run(ownerId, k.id, t);
              cascaded.push(k);
            }
            if (kids.length) changes.push(`Also moved ${kids.length} child account(s) sharing the old CSM to ${nm("users", ownerId)}`);
          }
        }
      }
      for (const m of tenantMetrics(t)) {
        const key = `metric_${m.id}`;
        if (!fd.has(key) || !canEditMetric(ctx, m)) continue;
        if (renewalDrivenDate(t, id, m.id)) continue; // counted from the Renewal Date (synced below), never typed over
        const c = writeMetricValue(t, id, m, fd.get(key), ctx.user.id, "manual");
        if (c) changes.push(c);
      }
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (changes.length) {
    syncRenewalCountdown(t, [id]); // Days to Renewal follows the renewal date
    recalcAccount(t, id);
    audit(ctx, "company", existing ? "account.update" : "account.create", changes.join("; "), { accountId: id });
    const newOwner = (db().prepare("SELECT owner_id FROM accounts WHERE id = ?").get(id) as { owner_id: number | null }).owner_id;
    for (const k of cascaded)
      audit(ctx, "company", "account.update", `Owner: ${nm("users", existing?.owner_id ?? null)} → ${nm("users", newOwner)} (followed Parent account CSM change)`, { accountId: k.id });
  }
  revalidatePath("/w", "layout");
  if (!existing) redirect(`/w/accounts/${id}`);
  return { ok: changes.length ? `Saved ${changes.length} change(s). Score recalculated.` : "No changes." };
}

/** Inline single-metric update from Account Detail. */
export async function updateMetricInlineAction(accountId: number, metricId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenant();
  const t = ctx.tenant.id;
  if (!canSeeAccount(ctx, accountId)) return { error: "Account not found." };
  const m = tenantMetrics(t).find((x) => x.id === metricId);
  if (!m) return { error: "Metric not found." };
  if (!canEditMetric(ctx, m)) return { error: `${m.name} is updated via data import / admin only.` };
  if (renewalDrivenDate(t, accountId, m.id)) return { error: RENEWAL_DRIVEN_MSG };
  let change: string | null;
  try {
    change = writeMetricValue(t, accountId, m, fd.get("value"), ctx.user.id, "manual");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const note = str(fd, "note");
  if (change || note) {
    syncRenewalCountdown(t, [accountId]);
    recalcAccount(t, accountId);
    audit(ctx, "company", "account.metric.update", change ? (note ? `${change} — note: ${note}` : change) : `${m.name} confirmed unchanged — note: ${note}`, { accountId });
  }
  revalidatePath("/w", "layout");
  return { ok: change ? "Updated." : "Confirmed (no change)." };
}

export async function deleteAccountAction(accountId: number) {
  const ctx = await requireTenantAdmin();
  const a = db().prepare("SELECT name FROM accounts WHERE id = ? AND tenant_id = ?").get(accountId, ctx.tenant.id) as { name: string } | undefined;
  if (!a) return;
  db().prepare("DELETE FROM accounts WHERE id = ? AND tenant_id = ?").run(accountId, ctx.tenant.id);
  audit(ctx, "company", "account.delete", { name: a.name });
  revalidatePath("/w", "layout");
  redirect("/w/accounts");
}

export async function recalcAllAction(_: ActionResult): Promise<ActionResult> {
  const ctx = await requireTenantAdmin();
  const r = await rescoreTenant(ctx.tenant.id); // in slices: other companies keep working meanwhile
  audit(ctx, "company", "scores.recalculate_all", { accounts: r.count });
  revalidatePath("/w", "layout");
  return { ok: r.background ? `Recalculated: ${rescoreMessage(r)}` : `Recalculated ${r.count} account(s).` };
}

/**
 * Downsizing / restructuring (OBS-0007): reassign several selected accounts to one owner at once.
 * Same rules as editing one account: the actor must manage accounts, see each one, and may only
 * assign owners in their own team (Company Admins: anyone active).
 */
export async function bulkReassignAccountsAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const ctx = await requireTenant();
  if (!canManageAccounts(ctx)) return { error: "You don't have permission to reassign accounts." };
  const t = ctx.tenant.id;
  const ids = [...new Set(fd.getAll("ids").map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))];
  if (!ids.length) return { error: "Tick the accounts to reassign first." };
  if (ids.length > 5000) return { error: "Reassign at most 5,000 accounts at a time." };
  const ownerId = Number(str(fd, "owner_id"));
  if (!assignableOwners(ctx).some((o) => o.id === ownerId)) return { error: "Choose a new owner from your team." };
  if (ids.some((id) => !canSeeAccount(ctx, id))) return { error: "Some of the selected accounts are outside your view." };
  const cascade = str(fd, "cascade_children") === "1";
  const moved: { id: number; from: number | null }[] = [];
  tx(() => {
    const get = db().prepare("SELECT id, owner_id FROM accounts WHERE id = ? AND tenant_id = ?");
    const set = db().prepare("UPDATE accounts SET owner_id = ?, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?");
    const kids = db().prepare("SELECT id, owner_id FROM accounts WHERE tenant_id = ? AND parent_account_id = ? AND owner_id IS ?");
    const done = new Set<number>();
    for (const id of ids) {
      const a = get.get(id, t) as { id: number; owner_id: number | null } | undefined;
      if (!a || done.has(id)) continue;
      if (a.owner_id !== ownerId) { set.run(ownerId, id, t); moved.push({ id, from: a.owner_id }); }
      done.add(id);
      if (cascade) for (const k of kids.all(t, id, a.owner_id) as { id: number; owner_id: number | null }[]) {
        if (done.has(k.id) || k.owner_id === ownerId) continue;
        set.run(ownerId, k.id, t); moved.push({ id: k.id, from: k.owner_id }); done.add(k.id);
      }
    }
  });
  const to = nm("users", ownerId);
  for (const m of moved) audit(ctx, "company", "account.update", `Owner: ${nm("users", m.from)} → ${to} (bulk reassignment)`, { accountId: m.id });
  revalidatePath("/w", "layout");
  return { ok: moved.length ? `Reassigned ${moved.length} account(s) to ${to}.` : `Nothing to change: they already belong to ${to}.` };
}
