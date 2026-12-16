import "server-only";
import { db } from "./db";
import type { TenantCtx } from "./auth";

/**
 * Visibility = own book + every account owned by anyone in the user's reporting subtree
 * (unlimited depth) + accounts in additionally granted Business Units (a granted parent unit
 * rolls up all of its child sub-units, unlimited depth) + individually granted
 * accounts + every Child account of a customer Parent account owned by the user or anyone in
 * their subtree (even when the Child has a different, exception CSM). The reverse does not hold:
 * owning only a Child does not reveal its Parent or siblings (least privilege).
 * Company Admins (and an inspecting Super Admin) see the whole tenant.
 * ALWAYS constrained by tenant_id.
 */
export function accountScope(ctx: TenantCtx, alias = "a"): { where: string; params: (number | string)[] } {
  const t = ctx.tenant.id;
  if (ctx.isAdmin) return { where: `${alias}.tenant_id = ?`, params: [t] };
  const u = ctx.user.id;
  return {
    where: `${alias}.tenant_id = ? AND (
      ${alias}.owner_id IN (
        WITH RECURSIVE sub(id) AS (
          SELECT ? UNION SELECT x.id FROM users x JOIN sub ON x.reports_to = sub.id WHERE x.tenant_id = ?
        ) SELECT id FROM sub)
      OR ${alias}.bu_id IN (
        WITH RECURSIVE gb(id) AS (
          SELECT bu_id FROM user_bu_grants WHERE user_id = ? AND tenant_id = ?
          UNION SELECT b.id FROM business_units b JOIN gb ON b.parent_bu_id = gb.id WHERE b.tenant_id = ?
        ) SELECT id FROM gb)
      OR ${alias}.id IN (SELECT account_id FROM user_account_grants WHERE user_id = ? AND tenant_id = ?)
      OR ${alias}.parent_account_id IN (
        SELECT p.id FROM accounts p WHERE p.tenant_id = ? AND p.owner_id IN (
          WITH RECURSIVE sub2(id) AS (
            SELECT ? UNION SELECT x.id FROM users x JOIN sub2 ON x.reports_to = sub2.id WHERE x.tenant_id = ?
          ) SELECT id FROM sub2))
    )`,
    params: [t, u, t, u, t, t, u, t, t, u, t],
  };
}

export function canSeeAccount(ctx: TenantCtx, accountId: number): boolean {
  const s = accountScope(ctx);
  return !!db().prepare(`SELECT 1 FROM accounts a WHERE a.id = ? AND ${s.where}`).get(accountId, ...s.params);
}

/** ids of the user plus everyone beneath them (unlimited depth) */
export function subtreeUserIds(tenantId: number, userId: number): number[] {
  return (
    db().prepare(
      `WITH RECURSIVE sub(id) AS (SELECT ? UNION SELECT x.id FROM users x JOIN sub ON x.reports_to = sub.id WHERE x.tenant_id = ?)
       SELECT id FROM sub`
    ).all(userId, tenantId) as { id: number }[]
  ).map((r) => r.id);
}

export function hasDirectReports(tenantId: number, userId: number): boolean {
  return !!db().prepare("SELECT 1 FROM users WHERE tenant_id = ? AND reports_to = ? LIMIT 1").get(tenantId, userId);
}

/** Leaders (anyone with reports) and admins can create/edit account records within scope. */
export function canManageAccounts(ctx: TenantCtx): boolean {
  return ctx.isAdmin || hasDirectReports(ctx.tenant.id, ctx.user.id);
}

/** Users that may be set as Account Owner by this actor. */
export function assignableOwners(ctx: TenantCtx): { id: number; name: string; email: string }[] {
  const rows = db().prepare(
    "SELECT id, name, email FROM users WHERE tenant_id = ? AND status = 'active' ORDER BY name"
  ).all(ctx.tenant.id) as { id: number; name: string; email: string }[];
  if (ctx.isAdmin) return rows;
  const allowed = new Set(subtreeUserIds(ctx.tenant.id, ctx.user.id));
  return rows.filter((r) => allowed.has(r.id));
}
