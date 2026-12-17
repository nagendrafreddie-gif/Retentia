import "server-only";
import { db } from "./db";
import { describeNode, evalNode, type StoredValue } from "./metric-utils";
import { ruleCategory } from "./categories";
import { syncAlerts, type AlertTrigger } from "./alerts";
import { todayIn } from "./dates";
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
      fired.push({ ruleId: rule.id, name: rule.name, points: rule.points, flag: rule.flag, reason: describeNode(cond, c.metrics), recommendation: rule.recommendation ?? "", category: ruleCategory(cond, c.metrics) });
      if (rule.flag !== "none") flagStatus = worst(flagStatus ?? "green", rule.flag);
    }
  }
  const base = c.tenant.base_score;
  const rawScore = base + fired.reduce((s, f) => s + f.points, 0);
  const score = Math.max(0, Math.min(Math.max(100, base), rawScore));
  const thresholdStatus: Status = score >= c.tenant.green_min ? "green" : score >= c.tenant.yellow_min ? "yellow" : "red";
  return { base, fired, rawScore, score, thresholdStatus, flagStatus, status: worst(thresholdStatus, flagStatus), computedAt: new Date().toISOString() };
}

/** Current category of every active rule (for explanations stored before rules had one). */
export function ruleCategories(tenantId: number) {
  const c = loadCtx(tenantId);
  return new Map(c.rules.map(({ rule, cond }) => [rule.id, ruleCategory(cond, c.metrics)]));
}

function valuesFor(accountId: number): Map<number, StoredValue> {
  const rows = db().prepare("SELECT metric_id, value_num, value_text FROM metric_values WHERE account_id = ?").all(accountId) as
    (StoredValue & { metric_id: number })[];
  return new Map(rows.map((r) => [r.metric_id, { value_num: r.value_num, value_text: r.value_text }]));
}

/** Alerts the explanation calls for: each fired rule with raise_alert (severity = its flag, Info without one). */
function alertTriggers(c: Ctx, e: Explain): AlertTrigger[] {
  const byId = new Map(c.rules.map((r) => [r.rule.id, r.rule]));
  return e.fired.filter((f) => byId.get(f.ruleId)?.raise_alert).map((f) => ({
    ruleId: f.ruleId, ruleName: f.name, kind: "rule" as const, severity: f.flag === "none" ? "info" as const : f.flag,
    summary: f.reason, recommendation: f.recommendation ?? "", category: f.category ?? null,
  }));
}

function persist(c: Ctx, tenantId: number, accountId: number, e: Explain) {
  // one transaction (a savepoint when called inside a slice): the score and its alerts change together
  db().transaction(() => {
    writeScore(tenantId, accountId, e);
    syncAlerts(tenantId, accountId, alertTriggers(c, e), new Set(e.fired.map((f) => f.ruleId)));
  })();
}

function writeScore(tenantId: number, accountId: number, e: Explain) {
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
  persist(c, tenantId, accountId, computeExplain(c, valuesFor(accountId)));
}

export function recalcAccounts(tenantId: number, accountIds: number[]) {
  const c = loadCtx(tenantId);
  db().transaction(() => {
    for (const id of accountIds) persist(c, tenantId, id, computeExplain(c, valuesFor(id)));
  })();
}

export function recalcTenant(tenantId: number): number {
  const ids = (db().prepare("SELECT id FROM accounts WHERE tenant_id = ?").all(tenantId) as { id: number }[]).map((r) => r.id);
  recalcAccounts(tenantId, ids);
  return ids.length;
}

// ---------------------------------------------------------------- H2: heavy work without freezing other companies
//
// SQLite calls are synchronous: one long loop holds the whole server, so every other company waited for a
// 5,000-row import or a full rescore. Work is now done in slices of about 12 ms, each in its own transaction,
// with a short pause between slices so other requests are answered in the gaps.

/** Time budget of one slice of heavy work, in milliseconds. */
export const SLICE_MS = 12;
/** Pause between slices: long enough for waiting requests to get through several steps, not just one. */
export const yieldToOthers = () => new Promise<void>((r) => setTimeout(r, 4));

/** Runs fn over items in time slices (one transaction per slice), yielding between slices. */
export async function inSlices<T>(items: T[], fn: (item: T, index: number) => void, stop?: () => boolean): Promise<boolean> {
  let i = 0;
  while (i < items.length) {
    if (stop?.()) return false;
    const start = performance.now();
    db().transaction(() => {
      do { fn(items[i], i); i++; } while (i < items.length && performance.now() - start < SLICE_MS);
    })();
    if (i < items.length) await yieldToOthers();
  }
  return true;
}

// a newer full rescore of a company makes older rescoring of that company pointless: they stop early
const fullGen = new Map<number, number>();

/** Rescores the given accounts in slices. Returns false if a newer full rescore took over. */
export async function recalcAccountsAsync(tenantId: number, accountIds: number[]): Promise<boolean> {
  const gen = fullGen.get(tenantId) ?? 0;
  const c = loadCtx(tenantId);
  return inSlices(accountIds, (id) => persist(c, tenantId, id, computeExplain(c, valuesFor(id))), () => (fullGen.get(tenantId) ?? 0) !== gen);
}

/** Companies up to this size are rescored before the click returns; bigger ones in the background. */
export const BACKGROUND_FROM = 2000;

/**
 * Rescores a whole company after a rule or setting change. Small companies: waits (a second or two at
 * most) so the page shows new scores. Large ones: returns at once and rescores in the background.
 */
export async function rescoreTenant(tenantId: number): Promise<{ count: number; background: boolean }> {
  const gen = (fullGen.get(tenantId) ?? 0) + 1;
  fullGen.set(tenantId, gen);
  const ids = (db().prepare("SELECT id FROM accounts WHERE tenant_id = ?").all(tenantId) as { id: number }[]).map((r) => r.id);
  const c = loadCtx(tenantId);
  const job = inSlices(ids, (id) => persist(c, tenantId, id, computeExplain(c, valuesFor(id))), () => fullGen.get(tenantId) !== gen);
  if (ids.length < BACKGROUND_FROM) { await job; return { count: ids.length, background: false }; }
  job.catch((e) => console.error(`[rescore] company ${tenantId}:`, e));
  return { count: ids.length, background: true };
}

export const rescoreMessage = (r: { count: number; background: boolean }) =>
  r.background ? `Rescoring ${r.count.toLocaleString("en-US")} accounts in the background; scores update within a minute.` : `Scores recalculated.`;

/**
 * Bump when explanations or alerts gain something that existing accounts should get without waiting for an
 * edit (2026-12-17: recommendations, categories, alerts).
 */
export const SCORING_VERSION = "2026-12-17.alerts";

/**
 * Once per India calendar day per company (on its first request of the day), and at once after a
 * SCORING_VERSION change: rescore the company in time slices. Alerts depend on time as well as on values
 * (a suppression ends, a score-drop window moves on), so they are re-checked at least daily.
 * After a version change small companies are rescored before the page is shown; otherwise in the background.
 */
export async function ensureFreshScores(tenantId: number): Promise<void> {
  const key = `rescore:${tenantId}`;
  const want = `${SCORING_VERSION}|${todayIn()}`;
  const last = (db().prepare("SELECT value FROM app_meta WHERE key = ?").get(key) as { value: string } | undefined)?.value;
  if (last === want) return;
  db().prepare("INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, want);
  const job = rescoreTenant(tenantId).catch((e) => console.error(`[rescore] company ${tenantId}:`, e));
  if (last?.split("|")[0] !== SCORING_VERSION) await job;
}
