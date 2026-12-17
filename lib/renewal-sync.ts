import "server-only";
import { db } from "./db";
import { todayIn } from "./dates";
import { daysUntil, isDaysToRenewal } from "./renewal";
import { recalcAccountsAsync } from "./scoring";

/**
 * Keeps the "Days to Renewal" metric equal to the days left until each account's renewal date, counted
 * from today in India. It used to be a typed-in number that never counted down, while scoring rules
 * (e.g. "renewal within 90 days") read it. Accounts without a renewal date keep whatever was typed;
 * accounts with one cannot be typed over (see renewalDrivenDate).
 * Returns the ids of accounts whose value changed: the caller rescores them.
 */
/** The company's Days to Renewal metric (the one the countdown fills in), if it has one. */
function countdownMetric(tenantId: number) {
  return (db().prepare("SELECT id, name, format FROM metrics WHERE tenant_id = ? ORDER BY sort_order, id").all(tenantId) as { id: number; name: string; format: string }[])
    .find(isDaysToRenewal);
}

/**
 * Days to Renewal has ONE source per account: while the account has a Renewal Date the value is
 * always the countdown and cannot be typed over (a typed value used to be accepted, logged, and
 * silently replaced a moment later). Returns that Renewal Date when `metricId` is the countdown
 * metric and the account has one; null when a typed value is allowed (no Renewal Date).
 */
export function renewalDrivenDate(tenantId: number, accountId: number, metricId: number): string | null {
  if (countdownMetric(tenantId)?.id !== metricId) return null;
  const a = db().prepare("SELECT renewal_date FROM accounts WHERE id = ? AND tenant_id = ?").get(accountId, tenantId) as { renewal_date: string | null } | undefined;
  return a?.renewal_date && daysUntil(a.renewal_date) != null ? a.renewal_date : null;
}

export function syncRenewalCountdown(tenantId: number, accountIds?: number[], now = new Date()): number[] {
  const metric = countdownMetric(tenantId);
  if (!metric) return [];
  const rows = db().prepare(
    `SELECT a.id, a.renewal_date, v.value_num FROM accounts a
     LEFT JOIN metric_values v ON v.account_id = a.id AND v.metric_id = ?
     WHERE a.tenant_id = ? AND a.renewal_date IS NOT NULL`
  ).all(metric.id, tenantId) as { id: number; renewal_date: string; value_num: number | null }[];
  const only = accountIds ? new Set(accountIds) : null;
  const upsert = db().prepare(
    `INSERT INTO metric_values (tenant_id, account_id, metric_id, value_num, value_text, source, updated_by, updated_at)
     VALUES (?, ?, ?, ?, NULL, 'renewal_date', NULL, datetime('now'))
     ON CONFLICT(account_id, metric_id) DO UPDATE SET value_num = excluded.value_num, value_text = NULL,
       source = excluded.source, updated_by = NULL, updated_at = excluded.updated_at`
  );
  const changed: number[] = [];
  db().transaction(() => {
    for (const r of rows) {
      if (only && !only.has(r.id)) continue;
      const days = daysUntil(r.renewal_date, now);
      if (days == null || days === r.value_num) continue;
      upsert.run(tenantId, r.id, metric.id, days);
      changed.push(r.id);
    }
  })();
  return changed;
}

/** Once per India calendar day per company (on its first request of the day): count every renewal down. */
export function ensureDailyRenewalCountdown(tenantId: number, now = new Date()) {
  const key = `renewal_countdown:${tenantId}`;
  const today = todayIn(undefined, now);
  const last = db().prepare("SELECT value FROM app_meta WHERE key = ?").get(key) as { value: string } | undefined;
  if (last?.value === today) return;
  db().prepare("INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, today);
  const changed = syncRenewalCountdown(tenantId, undefined, now);
  // rescored in the background, in slices, so this request and other companies are not held up
  if (changed.length) recalcAccountsAsync(tenantId, changed).catch((e) => console.error(`[renewal countdown] company ${tenantId}:`, e));
}
