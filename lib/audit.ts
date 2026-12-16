import "server-only";
import { db } from "./db";
import type { Ctx } from "./auth";

/**
 * Platform-scope entries: Super Admin actions in the Platform Console.
 * Company-scope entries: actions inside a tenant workspace. When a Super Admin acts
 * while inspecting a tenant, the row is flagged via_impersonation and also appears in
 * the Platform Audit Log.
 */
export function audit(
  ctx: Ctx,
  scope: "platform" | "company",
  action: string,
  details: string | Record<string, unknown> = "",
  opts: { tenantId?: number | null; accountId?: number | null } = {}
) {
  const tenantId = opts.tenantId !== undefined ? opts.tenantId : ctx.tenant?.id ?? null;
  db().prepare(
    `INSERT INTO audit_log (scope, tenant_id, account_id, actor_id, actor_email, via_impersonation, action, details)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    scope,
    tenantId,
    opts.accountId ?? null,
    ctx.user.id,
    ctx.user.email,
    scope === "company" && ctx.impersonating ? 1 : 0,
    action,
    typeof details === "string" ? details : JSON.stringify(details)
  );
}
