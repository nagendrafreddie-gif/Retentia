import "server-only";
import { db } from "./db";
import { accountScope } from "./scope";
import { canEditMetric, tenantMetrics } from "./accounts";
import { metricOptions, type StoredValue } from "./metric-utils";
import type { TenantCtx } from "./auth";
import type { Account, Metric } from "./types";
import type { MetricLite } from "@/components/metric-input";
import { statusFromParam } from "./status";
import { buSubtreeSql, buTree } from "./bu";
import { addDays, todayIn } from "./dates";

export type AccountRow = Account & {
  owner_name: string | null; bu_name: string | null;
  /** customer hierarchy context (parent name is shown read-only even when the parent itself is not visible) */
  parent_name: string | null; parent_owner_id: number | null; parent_dimension: string | null;
  /** number of Child accounts linked under this one in the tenant */
  child_count: number;
};

/**
 * status: green | amber | red | unscored ("yellow" still accepted); bu: internal unit id (rolls up child units)
 * or "none"; renewal: "<N>d" = renewing between today and today + N days;
 * hier: parent | child | standalone (customer account hierarchy); family: parent account id = that Parent + its Children.
 */
export interface AccountFilters { q?: string; status?: string; owner?: string; bu?: string; role?: string; renewal?: string; hier?: string; family?: string; rollup?: string }

export const ACCOUNT_SELECT = `SELECT a.*, o.name owner_name, b.name bu_name,
       p.name parent_name, p.owner_id parent_owner_id, p.child_dimension_type parent_dimension,
       (SELECT COUNT(*) FROM accounts c WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id) child_count
     FROM accounts a
     LEFT JOIN users o ON o.id = a.owner_id LEFT JOIN business_units b ON b.id = a.bu_id
     LEFT JOIN accounts p ON p.id = a.parent_account_id AND p.tenant_id = a.tenant_id`;

/** "90d" -> 90 (1..3650), else null */
export function renewalDays(p: string | undefined): number | null {
  const m = /^(\d{1,4})d?$/i.exec((p ?? "").trim());
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 3650 ? n : null;
}

export function scopedAccounts(ctx: TenantCtx, f: AccountFilters = {}): AccountRow[] {
  const s = accountScope(ctx);
  const where = [s.where];
  const params: (string | number)[] = [...s.params];
  if (f.q) { where.push("a.name LIKE ?"); params.push(`%${f.q}%`); }
  const st = statusFromParam(f.status);
  if (st === "unscored") where.push("a.status IS NULL");
  else if (st) { where.push("a.status = ?"); params.push(st); }
  if (f.owner === "none") where.push("a.owner_id IS NULL");
  else if (f.owner) { where.push("a.owner_id = ?"); params.push(Number(f.owner)); }
  if (f.bu === "none") where.push("a.bu_id IS NULL");
  else if (f.bu && Number(f.bu)) { const s = buSubtreeSql("a.bu_id", ctx.tenant.id, Number(f.bu)); where.push(s.sql); params.push(...s.params); }
  const rd = renewalDays(f.renewal);
  if (rd != null) {
    const today = todayIn(); // calendar date in India, not UTC
    where.push("a.renewal_date >= ? AND a.renewal_date <= ?");
    params.push(today, addDays(today, rd));
  }
  if (f.role) { where.push("o.role_id = ?"); params.push(Number(f.role)); }
  const hasKids = "EXISTS (SELECT 1 FROM accounts c WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id)";
  if (f.hier === "parent") where.push(`a.parent_account_id IS NULL AND ${hasKids}`);
  else if (f.hier === "child") where.push("a.parent_account_id IS NOT NULL");
  else if (f.hier === "standalone") where.push(`a.parent_account_id IS NULL AND NOT ${hasKids}`);
  if (f.family && Number(f.family)) { where.push("(a.id = ? OR a.parent_account_id = ?)"); params.push(Number(f.family), Number(f.family)); }
  return db().prepare(
    `${ACCOUNT_SELECT}
     WHERE ${where.join(" AND ")}
     ORDER BY CASE a.status WHEN 'red' THEN 0 WHEN 'yellow' THEN 1 WHEN 'green' THEN 2 ELSE 3 END, a.score ASC, a.name`
  ).all(...params) as AccountRow[];
}

export interface ParentOption { id: number; name: string; owner_id: number | null; owner_name: string | null; dimension: string | null; segments: string[] }

/** Top-level accounts the actor can see, eligible as a Parent (optionally excluding one account). */
export function parentOptions(ctx: TenantCtx, excludeId?: number): ParentOption[] {
  const s = accountScope(ctx);
  const rows = db().prepare(
    `SELECT a.id, a.name, a.owner_id, o.name owner_name, a.child_dimension_type dimension,
            (SELECT GROUP_CONCAT(DISTINCT c.child_segment_label) FROM accounts c
              WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id AND c.child_segment_label IS NOT NULL) segs
     FROM accounts a LEFT JOIN users o ON o.id = a.owner_id
     WHERE ${s.where} AND a.parent_account_id IS NULL AND a.id != ?
     ORDER BY a.name COLLATE NOCASE`
  ).all(...s.params, excludeId ?? -1) as (Omit<ParentOption, "segments"> & { segs: string | null })[];
  return rows.map(({ segs, ...r }) => ({ ...r, segments: segs ? segs.split(",") : [] }));
}

/** Top-level accounts with at least one child in the tenant, visible to the actor (for the Parent Family filter). */
export function parentFamilies(ctx: TenantCtx): { id: number; name: string; n: number }[] {
  const s = accountScope(ctx);
  return db().prepare(
    `SELECT a.id, a.name, (SELECT COUNT(*) FROM accounts c WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id) n
     FROM accounts a WHERE ${s.where} AND a.parent_account_id IS NULL
       AND EXISTS (SELECT 1 FROM accounts c WHERE c.tenant_id = a.tenant_id AND c.parent_account_id = a.id)
     ORDER BY a.name COLLATE NOCASE`
  ).all(...s.params) as { id: number; name: string; n: number }[];
}

export function metricLites(ctx: TenantCtx, metrics: Metric[] = tenantMetrics(ctx.tenant.id)): MetricLite[] {
  return metrics.map((m) => ({ id: m.id, name: m.name, format: m.format, options: metricOptions(m), editable: canEditMetric(ctx, m), editable_by: m.editable_by }));
}

export type ValueRow = StoredValue & { account_id: number; metric_id: number; updated_at: string; source: string; updated_by_name: string | null };

export function valuesByAccount(tenantId: number, accountIds: number[]): Map<number, Map<number, ValueRow>> {
  const out = new Map<number, Map<number, ValueRow>>();
  if (!accountIds.length) return out;
  // chunk to stay under SQLite variable limits
  for (let i = 0; i < accountIds.length; i += 500) {
    const chunk = accountIds.slice(i, i + 500);
    const rows = db().prepare(
      `SELECT v.*, u.name updated_by_name FROM metric_values v LEFT JOIN users u ON u.id = v.updated_by
       WHERE v.tenant_id = ? AND v.account_id IN (${chunk.map(() => "?").join(",")})`
    ).all(tenantId, ...chunk) as ValueRow[];
    for (const r of rows) {
      if (!out.has(r.account_id)) out.set(r.account_id, new Map());
      out.get(r.account_id)!.set(r.metric_id, r);
    }
  }
  return out;
}

export function lookups(tenantId: number) {
  return {
    users: db().prepare("SELECT id, name, email, status FROM users WHERE tenant_id = ? ORDER BY name").all(tenantId) as { id: number; name: string; email: string; status: string }[],
    /** tree order; `label` is indented for dropdowns, `name` stays the plain unit name */
    bus: buTree(tenantId).map((b) => ({ id: b.id, name: b.name, label: b.label, depth: b.depth })),
    roles: db().prepare("SELECT id, name FROM roles WHERE tenant_id = ? ORDER BY name").all(tenantId) as { id: number; name: string }[],
  };
}
