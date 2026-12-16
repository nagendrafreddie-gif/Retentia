import "server-only";
import { db } from "./db";
import { formatMetricValue, parseMetricInput, type StoredValue } from "./metric-utils";
import type { TenantCtx } from "./auth";
import type { Metric } from "./types";

export function tenantMetrics(tenantId: number): Metric[] {
  return db().prepare("SELECT * FROM metrics WHERE tenant_id = ? ORDER BY sort_order, id").all(tenantId) as Metric[];
}

export function canEditMetric(ctx: TenantCtx, m: Metric) {
  return ctx.isAdmin || m.editable_by === "csm";
}

/**
 * Writes one metric value; returns a human-readable change string if it changed, else null.
 * Caller must have checked tenant/visibility/permissions.
 */
export function writeMetricValue(
  tenantId: number, accountId: number, m: Metric, input: unknown, userId: number | null, source: "manual" | "import", formatted?: string
): string | null {
  const parsed: StoredValue | null = parseMetricInput(m, input, formatted);
  const prev = db().prepare("SELECT value_num, value_text FROM metric_values WHERE account_id = ? AND metric_id = ?").get(accountId, m.id) as StoredValue | undefined;
  const same = (prev ?? null) === null ? parsed === null : !!parsed && prev!.value_num === parsed.value_num && prev!.value_text === parsed.value_text;
  if (same) {
    // still refresh the timestamp so "stale" tracking reflects a confirmed value
    if (parsed) db().prepare("UPDATE metric_values SET updated_at = datetime('now'), updated_by = ?, source = ? WHERE account_id = ? AND metric_id = ?").run(userId, source, accountId, m.id);
    return null;
  }
  if (!parsed) {
    db().prepare("DELETE FROM metric_values WHERE account_id = ? AND metric_id = ?").run(accountId, m.id);
  } else {
    db().prepare(
      `INSERT INTO metric_values (tenant_id, account_id, metric_id, value_num, value_text, source, updated_by, updated_at)
       VALUES (?,?,?,?,?,?,?,datetime('now'))
       ON CONFLICT(account_id, metric_id) DO UPDATE SET value_num = excluded.value_num, value_text = excluded.value_text,
         source = excluded.source, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
    ).run(tenantId, accountId, m.id, parsed.value_num, parsed.value_text, source, userId);
  }
  return `${m.name}: ${formatMetricValue(m, prev ?? null)} → ${formatMetricValue(m, parsed)}`;
}
