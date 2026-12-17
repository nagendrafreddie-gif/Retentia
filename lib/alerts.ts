import "server-only";
import { db } from "./db";
import { accountScope } from "./scope";
import { buSubtreeSql } from "./bu";
import { todayIn } from "./dates";
import { isMetricCategory } from "./categories";
import { ACTIVE_STATUSES, AUTO_RESOLUTION, severityFromParam, type Alert, type AlertKind, type AlertSeverity } from "./alert-shared";
import type { TenantCtx } from "./auth";

/** One reason to have an alert open right now (a rule with raise_alert that fires, or a score drop). */
export interface AlertTrigger {
  ruleId: number; ruleName: string; kind: AlertKind; severity: AlertSeverity;
  summary: string; recommendation: string; category: string | null;
}

function systemAudit(tenantId: number, accountId: number, action: string, details: Record<string, unknown>) {
  db().prepare(
    `INSERT INTO audit_log (scope, tenant_id, account_id, actor_id, actor_email, via_impersonation, action, details)
     VALUES ('company', ?, ?, NULL, 'system', 0, ?, ?)`
  ).run(tenantId, accountId, action, JSON.stringify(details));
}

/**
 * Brings an account's alerts in line with what fires now. Called by scoring (lib/scoring.ts persist) inside
 * the same transaction as the new score, so it also runs in the time-sliced rescoring.
 * - a trigger with no open/acknowledged alert opens one, unless a suppression is still running
 *   (no end date = suppressed until the rule stops firing; with an end date = up to and including that day)
 * - a suppression that has ended while the rule still fires reopens that alert
 * - an open, acknowledged or suppressed alert whose rule no longer fires (or was deleted, deactivated, or had
 *   alerts turned off) is resolved automatically ("Cleared automatically")
 * `firedRuleIds`: every rule that fired, with or without raise_alert (to explain an automatic close).
 */
export function syncAlerts(tenantId: number, accountId: number, triggers: AlertTrigger[], firedRuleIds: Set<number>) {
  const rows = db().prepare(
    "SELECT * FROM alerts WHERE tenant_id = ? AND account_id = ? AND status IN ('open','acknowledged','suppressed') ORDER BY id"
  ).all(tenantId, accountId) as Alert[];
  if (!rows.length && !triggers.length) return;
  const today = todayIn();
  const firing = new Set(triggers.map((t) => t.ruleId));
  for (const tr of triggers) {
    const mine = rows.filter((r) => r.rule_id === tr.ruleId);
    if (mine.some((r) => r.status === "open" || r.status === "acknowledged")) continue;
    const sup = mine.find((r) => r.status === "suppressed");
    if (sup && (sup.suppressed_until == null || sup.suppressed_until >= today)) continue;
    if (sup) {
      db().prepare("UPDATE alerts SET status = 'open', trigger_summary = ?, severity = ?, updated_at = datetime('now') WHERE id = ?")
        .run(tr.summary, tr.severity, sup.id);
      systemAudit(tenantId, accountId, "alert.reopen", { alert: sup.id, rule: tr.ruleName, reason: `suppression ended ${sup.suppressed_until}`, summary: tr.summary });
      continue;
    }
    const id = Number(db().prepare(
      `INSERT INTO alerts (tenant_id, account_id, rule_id, rule_name, kind, severity, status, trigger_summary, recommendation, category)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`
    ).run(tenantId, accountId, tr.ruleId, tr.ruleName, tr.kind, tr.severity, tr.summary, tr.recommendation, isMetricCategory(tr.category) ? tr.category : null).lastInsertRowid);
    systemAudit(tenantId, accountId, "alert.open", { alert: id, rule: tr.ruleName, kind: tr.kind, severity: tr.severity, summary: tr.summary });
  }
  for (const r of rows) {
    if (r.rule_id != null && firing.has(r.rule_id)) continue;
    const ruleRow = r.rule_id != null ? db().prepare("SELECT active FROM rules WHERE id = ? AND tenant_id = ?").get(r.rule_id, tenantId) as { active: number } | undefined : undefined;
    const why = !ruleRow || !ruleRow.active ? "The rule was deleted or deactivated."
      : firedRuleIds.has(r.rule_id!) ? "Alerts were turned off for this rule."
      : r.kind === "score_drop" ? "The health score is no longer down by the set amount." : "The rule no longer fires.";
    db().prepare(
      `UPDATE alerts SET status = 'resolved', resolved_at = datetime('now'), resolved_by = NULL, resolution_type = ?, resolution_notes = ?,
         auto_closed = 1, updated_at = datetime('now') WHERE id = ?`
    ).run(AUTO_RESOLUTION, why, r.id);
    systemAudit(tenantId, accountId, "alert.auto_resolve", { alert: r.id, rule: r.rule_name, was: r.status, why });
  }
}

export type AlertRow = Alert & {
  account_name: string; owner_id: number | null; owner_name: string | null; bu_id: number | null; bu_name: string | null;
  acknowledged_name: string | null; resolved_name: string | null; suppressed_name: string | null;
};

export interface AlertFilters { status?: string; severity?: string; owner?: string; bu?: string; category?: string; kind?: string; account?: number }

const ALERT_SELECT = `SELECT al.*, a.name account_name, a.owner_id, o.name owner_name, a.bu_id, b.name bu_name,
    ua.name acknowledged_name, ur.name resolved_name, us.name suppressed_name
  FROM alerts al
  JOIN accounts a ON a.id = al.account_id AND a.tenant_id = al.tenant_id
  LEFT JOIN users o ON o.id = a.owner_id LEFT JOIN business_units b ON b.id = a.bu_id
  LEFT JOIN users ua ON ua.id = al.acknowledged_by LEFT JOIN users ur ON ur.id = al.resolved_by LEFT JOIN users us ON us.id = al.suppressed_by`;

/** status filter values: active (open + acknowledged, the default), open, acknowledged, resolved, suppressed, all */
export function alertStatusSet(p: string | undefined): string[] | null {
  if (!p || p === "active") return ACTIVE_STATUSES;
  if (p === "all") return null;
  return ["open", "acknowledged", "resolved", "suppressed"].includes(p) ? [p] : ACTIVE_STATUSES;
}

/** Alerts on accounts the user can see (same visibility as the Accounts list), newest and worst first. */
export function scopedAlerts(ctx: TenantCtx, f: AlertFilters = {}, limit = 500): AlertRow[] {
  const s = accountScope(ctx);
  const where = [s.where, "al.tenant_id = ?"];
  const params: (string | number)[] = [...s.params, ctx.tenant.id];
  const st = alertStatusSet(f.status);
  if (st) { where.push(`al.status IN (${st.map(() => "?").join(",")})`); params.push(...st); }
  const sev = severityFromParam(f.severity);
  if (sev) { where.push("al.severity = ?"); params.push(sev); }
  if (f.owner === "none") where.push("a.owner_id IS NULL");
  else if (f.owner && Number(f.owner)) { where.push("a.owner_id = ?"); params.push(Number(f.owner)); }
  if (f.bu === "none") where.push("a.bu_id IS NULL");
  else if (f.bu && Number(f.bu)) { const b = buSubtreeSql("a.bu_id", ctx.tenant.id, Number(f.bu)); where.push(b.sql); params.push(...b.params); }
  if (f.category === "none") where.push("al.category IS NULL");
  else if (isMetricCategory(f.category)) { where.push("al.category = ?"); params.push(f.category); }
  if (f.kind === "rule" || f.kind === "score_drop") { where.push("al.kind = ?"); params.push(f.kind); }
  if (f.account) { where.push("al.account_id = ?"); params.push(f.account); }
  return db().prepare(
    `${ALERT_SELECT} WHERE ${where.join(" AND ")}
     ORDER BY CASE al.status WHEN 'open' THEN 0 WHEN 'acknowledged' THEN 1 WHEN 'suppressed' THEN 2 ELSE 3 END,
              CASE al.severity WHEN 'red' THEN 0 WHEN 'yellow' THEN 1 ELSE 2 END, al.opened_at DESC, al.id DESC
     LIMIT ${Math.max(1, Math.min(5000, Math.floor(limit)))}`
  ).all(...params) as AlertRow[];
}

/** Open + acknowledged alerts on accounts the user can see, by severity (optionally only these accounts). */
export function activeAlertCounts(ctx: TenantCtx, onlyAccounts?: Set<number>) {
  const s = accountScope(ctx);
  const rows = db().prepare(
    `SELECT al.account_id, al.severity FROM alerts al JOIN accounts a ON a.id = al.account_id
     WHERE ${s.where} AND al.tenant_id = ? AND al.status IN ('open','acknowledged')`
  ).all(...s.params, ctx.tenant.id) as { account_id: number; severity: AlertSeverity }[];
  const out = { red: 0, yellow: 0, info: 0, total: 0 };
  for (const r of rows) { if (onlyAccounts && !onlyAccounts.has(r.account_id)) continue; out[r.severity]++; out.total++; }
  return out;
}
