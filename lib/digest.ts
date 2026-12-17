import "server-only";
import { db } from "./db";
import { scopedAccounts, valuesByAccount, type AccountRow } from "./queries";
import { tenantMetrics } from "./accounts";
import type { TenantCtx } from "./auth";
import type { Explain, Status } from "./types";
import { statusLabel } from "./status";
import { daysBetween, todayIn } from "./dates";
import { scopedAlerts, type AlertRow } from "./alerts";
import { SEVERITY_LABEL, ALERT_STATUS_LABEL, ageDays } from "./alert-shared";
import { categoryLabel } from "./categories";

const PERIOD_DAYS = { daily: 1, weekly: 7, monthly: 30 } as const;
const RANK: Record<Status, number> = { green: 0, yellow: 1, red: 2 };

export interface RiskItem {
  account: AccountRow; prevScore: number | null; prevStatus: Status | null; delta: number | null;
  worsened: boolean; drivers: string;
  /** recommended actions of the rules behind the risk (worst first, no repeats) */
  actions: string[];
}
export interface RenewalItem { account: AccountRow; days: number }
export interface StaleItem { account: AccountRow; metric: string; lastUpdated: string | null }

const sqlTs = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19);

export function buildDigest(ctx: TenantCtx) {
  const t = ctx.tenant;
  const periodDays = PERIOD_DAYS[t.report_schedule];
  const since = new Date(Date.now() - periodDays * 864e5);
  const accounts = scopedAccounts(ctx);
  const ids = accounts.map((a) => a.id);

  // baseline score at the start of the reporting period
  const baseline = new Map<number, { score: number; status: Status }>();
  const q = db().prepare("SELECT score, status FROM score_history WHERE account_id = ? AND recorded_at <= ? ORDER BY recorded_at DESC, id DESC LIMIT 1");
  for (const id of ids) {
    const b = q.get(id, sqlTs(since)) as { score: number; status: Status } | undefined;
    if (b) baseline.set(id, b);
  }

  const recOf = new Map((db().prepare("SELECT id, recommendation FROM rules WHERE tenant_id = ?").all(t.id) as { id: number; recommendation: string }[]).map((r) => [r.id, r.recommendation]));
  const risks: RiskItem[] = [];
  for (const a of accounts) {
    const b = baseline.get(a.id) ?? null;
    const delta = b && a.score != null ? Math.round((a.score - b.score) * 10) / 10 : null;
    const worsened = !!(b && a.status && RANK[a.status] > RANK[b.status]);
    const dropped = delta != null && delta < 0;
    if (a.status === "red" || a.status === "yellow" || dropped) {
      const ex: Explain | null = a.explain_json ? JSON.parse(a.explain_json) : null;
      const worstFirst = ex ? ex.fired.slice().sort((x, y) => x.points - y.points) : [];
      const drivers = worstFirst.slice(0, 3).map((f) => `${f.name} (${f.points > 0 ? "+" : ""}${f.points})`).join("; ");
      const actions = [...new Set(worstFirst.map((f) => (recOf.get(f.ruleId) ?? f.recommendation ?? "").trim()).filter(Boolean))].slice(0, 3);
      risks.push({ account: a, prevScore: b?.score ?? null, prevStatus: b?.status ?? null, delta, worsened, drivers, actions });
    }
  }
  risks.sort((x, y) => Number(y.worsened) - Number(x.worsened) || RANK[y.account.status ?? "green"] - RANK[x.account.status ?? "green"] || (x.delta ?? 0) - (y.delta ?? 0));

  const today = todayIn(); // calendar date in India, not UTC
  const renewals: RenewalItem[] = accounts
    .filter((a) => a.renewal_date)
    .map((a) => ({ account: a, days: daysBetween(today, a.renewal_date!) }))
    .filter((r) => r.days >= 0 && r.days <= t.renewal_window_days)
    .sort((x, y) => x.days - y.days);

  const manual = tenantMetrics(t.id).filter((m) => m.editable_by === "csm");
  const vals = valuesByAccount(t.id, ids);
  const staleCut = Date.now() - t.stale_days * 864e5;
  const stale: StaleItem[] = [];
  for (const a of accounts)
    for (const m of manual) {
      const v = vals.get(a.id)?.get(m.id);
      const ts = v ? new Date(v.updated_at.replace(" ", "T") + "Z").getTime() : null;
      if (ts == null || ts < staleCut) stale.push({ account: a, metric: m.name, lastUpdated: v?.updated_at ?? null });
    }
  stale.sort((x, y) => (x.lastUpdated ?? "").localeCompare(y.lastUpdated ?? ""));

  // open + acknowledged alerts on the accounts in view (same visibility)
  const alerts: AlertRow[] = scopedAlerts(ctx, { status: "active" }, 5000);

  return { periodDays, since, schedule: t.report_schedule, accounts: accounts.length, risks, alerts, renewals, stale };
}

export function digestSheets(d: ReturnType<typeof buildDigest>) {
  return {
    "Risks & Score Drops": d.risks.map((r) => ({
      Account: r.account.name, Owner: r.account.owner_name ?? "", "Business Unit": r.account.bu_name ?? "",
      Status: statusLabel(r.account.status, ""), Score: r.account.score, "Status at period start": r.prevStatus ? statusLabel(r.prevStatus) : "n/a",
      "Score at period start": r.prevScore ?? "", "Score change": r.delta ?? "", Worsened: r.worsened ? "Yes" : "No",
      "Renewal Date": r.account.renewal_date ?? "", "Top drivers": r.drivers, "Recommended actions": r.actions.join(" | "),
    })),
    "Open Alerts": d.alerts.map((a) => ({
      Account: a.account_name, Owner: a.owner_name ?? "", "Business Unit": a.bu_name ?? "", Severity: SEVERITY_LABEL[a.severity],
      Status: ALERT_STATUS_LABEL[a.status], Alert: a.rule_name, Trigger: a.trigger_summary,
      Category: a.kind === "score_drop" ? "Score drop" : categoryLabel(a.category), "Recommended action": a.recommendation,
      Opened: a.opened_at, "Age (days)": ageDays(a.opened_at), "Acknowledged by": a.acknowledged_name ?? "",
    })),
    "Upcoming Renewals": d.renewals.map((r) => ({
      Account: r.account.name, Owner: r.account.owner_name ?? "", "Business Unit": r.account.bu_name ?? "",
      "Renewal Date": r.account.renewal_date, "Days to renewal": r.days, Status: statusLabel(r.account.status, ""), Score: r.account.score,
    })),
    "Stale Manual Fields": d.stale.map((s) => ({
      Account: s.account.name, Owner: s.account.owner_name ?? "", Field: s.metric, "Last updated": s.lastUpdated ?? "Never",
    })),
  };
}
