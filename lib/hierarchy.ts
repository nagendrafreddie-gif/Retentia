import "server-only";
import { db } from "./db";
import { tenantMetrics } from "./accounts";
import { daysUntil } from "./renewal";
import type { Metric, Status, Tenant } from "./types";

/**
 * Customer Parent / Child account hierarchy (the `accounts` table).
 * This is about the CUSTOMER's structure (a parent company and its regional / vertical subsidiaries),
 * and is deliberately separate from internal Business Units (`business_units`, our own org).
 *
 * Model: two levels. A top-level account (parent_account_id NULL) is "Standalone" until it has at
 * least one child, then it is a "Parent". A Child points at a top-level account of the same tenant.
 */

/** The account plus all of its descendants (tenant-bound, cycle-safe). */
export function accountDescendantIds(tenantId: number, accountId: number): number[] {
  return (db().prepare(
    `WITH RECURSIVE d(id) AS (
       SELECT id FROM accounts WHERE id = ? AND tenant_id = ?
       UNION SELECT a.id FROM accounts a JOIN d ON a.parent_account_id = d.id WHERE a.tenant_id = ?
     ) SELECT id FROM d`
  ).all(accountId, tenantId, tenantId) as { id: number }[]).map((r) => r.id);
}

export function childCount(tenantId: number, accountId: number): number {
  return (db().prepare("SELECT COUNT(*) n FROM accounts WHERE tenant_id = ? AND parent_account_id = ?").get(tenantId, accountId) as { n: number }).n;
}

export interface ParentRef { id: number; name: string; owner_id: number | null; parent_account_id: number | null; child_dimension_type: string | null }

/**
 * Throws a user-facing Error unless `parentId` may be the parent of `accountId` (0 / null = a new account):
 * same tenant, not itself, not one of its own descendants (no cycles), parent is top-level, and the
 * account being linked has no children of its own (hierarchy stays two levels).
 */
export function assertValidParent(tenantId: number, accountId: number | null, parentId: number | null): ParentRef | null {
  if (parentId == null) return null;
  const p = db().prepare(
    "SELECT id, name, owner_id, parent_account_id, child_dimension_type FROM accounts WHERE id = ? AND tenant_id = ?"
  ).get(parentId, tenantId) as ParentRef | undefined;
  if (!p) throw new Error("Parent account not found in this company.");
  if (accountId) {
    if (parentId === accountId) throw new Error("An account cannot be its own parent.");
    if (accountDescendantIds(tenantId, accountId).includes(parentId)) throw new Error("That would create a circular hierarchy: the chosen parent sits under this account.");
    const n = childCount(tenantId, accountId);
    if (n > 0) throw new Error(`This account is a Parent of ${n} child account(s), so it cannot become a Child. Move or unlink its children first.`);
  }
  if (p.parent_account_id != null) throw new Error(`"${p.name}" is itself a Child account. Choose a top-level / Parent account.`);
  return p;
}

const ARR_RE = /\bARR\b|annual recurring revenue/i;
/** The tenant's ARR metric: a currency metric named like ARR, else the first currency metric. */
export function arrMetric(tenantId: number, metrics: Metric[] = tenantMetrics(tenantId)): Metric | undefined {
  const cur = metrics.filter((m) => m.format === "currency");
  return cur.find((m) => ARR_RE.test(m.name)) ?? cur[0];
}

export interface FamilyMember { id: number; name: string; status: Status | null; score: number | null; renewal_date: string | null }
export interface FamilyStats {
  members: number;
  arrTotal: number; parentArr: number; childArr: number;
  counts: { green: number; yellow: number; red: number; none: number };
  /** ARR-weighted when ARR is tracked and non-zero, else a plain average of scored members */
  avgScore: number | null; overall: Status | null;
  earliest: { id: number; name: string; days: number; date: string } | null;
}

/** Roll-up across a Parent and the children passed in (callers pass only the children the viewer may see). */
export function familyStats(tenant: Pick<Tenant, "green_min" | "yellow_min">, parent: FamilyMember, children: FamilyMember[], arrOf: (id: number) => number): FamilyStats {
  const all = [parent, ...children];
  const counts = { green: 0, yellow: 0, red: 0, none: 0 };
  all.forEach((m) => counts[m.status ?? "none"]++);
  const parentArr = arrOf(parent.id);
  const childArr = children.reduce((s, c) => s + arrOf(c.id), 0);
  const scored = all.filter((m) => m.score != null);
  const wSum = scored.reduce((s, m) => s + arrOf(m.id), 0);
  const avgScore = !scored.length ? null : Math.round(
    wSum > 0 ? scored.reduce((s, m) => s + m.score! * arrOf(m.id), 0) / wSum : scored.reduce((s, m) => s + m.score!, 0) / scored.length
  );
  const overall: Status | null = avgScore == null ? null : avgScore >= tenant.green_min ? "green" : avgScore >= tenant.yellow_min ? "yellow" : "red";
  let earliest: FamilyStats["earliest"] = null;
  for (const m of all) {
    const d = daysUntil(m.renewal_date);
    if (d != null && (earliest == null || d < earliest.days)) earliest = { id: m.id, name: m.name, days: d, date: m.renewal_date! };
  }
  return { members: all.length, arrTotal: parentArr + childArr, parentArr, childArr, counts, avgScore, overall, earliest };
}

export const money = (n: number) =>
  n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`;
