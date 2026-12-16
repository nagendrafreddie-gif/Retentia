import "server-only";
import { db } from "./db";
import { describeNode, evalNode, type StoredValue } from "./metric-utils";
import type { ConditionNode, Explain, FiredRule, Metric, Rule, Status, Tenant } from "./types";

const RANK: Record<Status, number> = { green: 0, yellow: 1, red: 2 };
const worst = (a: Status, b: Status | null): Status => (b && RANK[b] > RANK[a] ? b : a);

interface Ctx { tenant: Tenant; metrics: Map<number, Metric>; rules: { rule: Rule; cond: ConditionNode }[] }

function loadCtx(tenantId: number): Ctx {
  const tenant = db().prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as Tenant;
  const metrics = new Map(
    (db().prepare("SELECT * FROM metrics WHERE tenant_id = ?").all(tenantId) as Metric[]).map((m) => [m.id, m])
  );
  const rules = (db().prepare("SELECT * FROM rules WHERE tenant_id = ? AND active = 1 ORDER BY sort_order, id").all(tenantId) as Rule[])
    .map((rule) => {
      try {
        return { rule, cond: JSON.parse(rule.condition_json) as ConditionNode };
      } catch {
        return null;
      }
    })
    .filter((x): x is { rule: Rule; cond: ConditionNode } => !!x);
  return { tenant, metrics, rules };
}

export function computeExplain(c: Ctx, values: Map<number, StoredValue>): Explain {
  const fired: FiredRule[] = [];
  let flagStatus: Status | null = null;
  for (const { rule, cond } of c.rules) {
    if (evalNode(cond, c.metrics, values)) {
      fired.push({ ruleId: rule.id, name: rule.name, points: rule.points, flag: rule.flag, reason: describeNode(cond, c.metrics) });
      if (rule.flag !== "none") flagStatus = worst(flagStatus ?? "green", rule.flag);
    }
  }
  const base = c.tenant.base_score;
  const rawScore = base + fired.reduce((s, f) => s + f.points, 0);
  const score = Math.max(0, Math.min(Math.max(100, base), rawScore));
  const thresholdStatus: Status = score >= c.tenant.green_min ? "green" : score >= c.tenant.yellow_min ? "yellow" : "red";
  return { base, fired, rawScore, score, thresholdStatus, flagStatus, status: worst(thresholdStatus, flagStatus), computedAt: new Date().toISOString() };
}

function valuesFor(accountId: number): Map<number, StoredValue> {
  const rows = db().prepare("SELECT metric_id, value_num, value_text FROM metric_values WHERE account_id = ?").all(accountId) as
    (StoredValue & { metric_id: number })[];
  return new Map(rows.map((r) => [r.metric_id, { value_num: r.value_num, value_text: r.value_text }]));
}

function persist(tenantId: number, accountId: number, e: Explain) {
  const prev = db().prepare("SELECT score, status FROM score_history WHERE account_id = ? ORDER BY id DESC LIMIT 1").get(accountId) as
    | { score: number; status: string }
    | undefined;
  db().prepare("UPDATE accounts SET score = ?, status = ?, explain_json = ?, scored_at = datetime('now') WHERE id = ? AND tenant_id = ?")
    .run(e.score, e.status, JSON.stringify(e), accountId, tenantId);
  if (!prev || prev.score !== e.score || prev.status !== e.status) {
    db().prepare("INSERT INTO score_history (tenant_id, account_id, score, status) VALUES (?, ?, ?, ?)").run(tenantId, accountId, e.score, e.status);
  }
}

export function recalcAccount(tenantId: number, accountId: number) {
  const c = loadCtx(tenantId);
  persist(tenantId, accountId, computeExplain(c, valuesFor(accountId)));
}

export function recalcAccounts(tenantId: number, accountIds: number[]) {
  const c = loadCtx(tenantId);
  db().transaction(() => {
    for (const id of accountIds) persist(tenantId, id, computeExplain(c, valuesFor(id)));
  })();
}

export function recalcTenant(tenantId: number): number {
  const ids = (db().prepare("SELECT id FROM accounts WHERE tenant_id = ?").all(tenantId) as { id: number }[]).map((r) => r.id);
  recalcAccounts(tenantId, ids);
  return ids.length;
}
