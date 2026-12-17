import "server-only";
import { db, STARTER_METRIC_CATEGORIES } from "./db";
import type { ConditionNode } from "./types";

/**
 * Starter configuration applied to every NEW company. Everything here is ordinary,
 * editable/deletable tenant data — nothing is hardcoded into the scoring engine.
 */
const STARTER_METRICS = [
  { name: "Adoption", kind: "quantitative", format: "percent", direction: "higher", editable_by: "admin", options: [], description: "Share of licensed users active in the last 30 days." },
  { name: "Days to Renewal", kind: "quantitative", format: "number", direction: "higher", editable_by: "admin", options: [], description: "Calendar days until contract renewal." },
  { name: "NPS", kind: "quantitative", format: "number", direction: "higher", editable_by: "admin", options: [], description: "Latest account-level Net Promoter Score (-100 to 100)." },
  { name: "Open Escalations", kind: "quantitative", format: "number", direction: "lower", editable_by: "admin", options: [], description: "Count of open P1/P2 escalations or exec complaints." },
  { name: "Customer Sentiment", kind: "qualitative", format: "picklist", direction: "higher", editable_by: "csm", options: ["Advocate", "Positive", "Neutral", "At-Risk", "Detractor"], description: "CSM judgement after the latest touchpoint." },
  { name: "Executive Sponsor Engaged", kind: "qualitative", format: "boolean", direction: "higher", editable_by: "csm", options: [], description: "Has the economic buyer / exec sponsor engaged this quarter?" },
] as const;

type StarterRule = { name: string; points: number; flag: "none" | "yellow" | "red"; recommendation: string; cond: (id: (n: string) => number) => ConditionNode };

const STARTER_RULES: StarterRule[] = [
  {
    name: "Renewal at risk: renewal inside 90 days with weak adoption or negative sentiment",
    points: -30, flag: "red",
    recommendation: "Book a renewal risk review with the executive sponsor this week and agree a recovery plan before the renewal date.",
    cond: (id) => ({ type: "group", op: "AND", children: [
      { type: "cond", metricId: id("Days to Renewal"), cmp: "<=", value: "90" },
      { type: "group", op: "OR", children: [
        { type: "cond", metricId: id("Adoption"), cmp: "<", value: "50" },
        { type: "cond", metricId: id("Customer Sentiment"), cmp: "==", value: "At-Risk" },
        { type: "cond", metricId: id("Customer Sentiment"), cmp: "==", value: "Detractor" },
      ] },
    ] }),
  },
  { name: "Low adoption", points: -20, flag: "yellow", recommendation: "Run an adoption workshop and share a usage plan with the customer's admins within 14 days.", cond: (id) => ({ type: "group", op: "AND", children: [{ type: "cond", metricId: id("Adoption"), cmp: "<", value: "40" }] }) },
  { name: "Negative sentiment", points: -15, flag: "none", recommendation: "Call the main contact to understand the concern and log the agreed next steps.", cond: (id) => ({ type: "group", op: "OR", children: [
    { type: "cond", metricId: id("Customer Sentiment"), cmp: "==", value: "At-Risk" },
    { type: "cond", metricId: id("Customer Sentiment"), cmp: "==", value: "Detractor" },
  ] }) },
  { name: "NPS detractor territory", points: -10, flag: "none", recommendation: "Follow up on the NPS feedback personally and close the loop with what will change.", cond: (id) => ({ type: "group", op: "AND", children: [{ type: "cond", metricId: id("NPS"), cmp: "<", value: "0" }] }) },
  { name: "Multiple open escalations", points: -15, flag: "yellow", recommendation: "Review open escalations with Support and send the customer a dated resolution plan.", cond: (id) => ({ type: "group", op: "AND", children: [{ type: "cond", metricId: id("Open Escalations"), cmp: ">=", value: "2" }] }) },
  { name: "No executive sponsor engagement", points: -10, flag: "none", recommendation: "Schedule an executive business review to re-engage the sponsor this quarter.", cond: (id) => ({ type: "group", op: "AND", children: [{ type: "cond", metricId: id("Executive Sponsor Engaged"), cmp: "==", value: "No" }] }) },
];

export function applyStarterConfig(tenantId: number) {
  const ids = new Map<string, number>();
  const ins = db().prepare(
    "INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, description, sort_order, category) VALUES (?,?,?,?,?,?,?,?,?,?)"
  );
  STARTER_METRICS.forEach((m, i) => {
    const r = ins.run(tenantId, m.name, m.kind, m.format, JSON.stringify(m.options), m.direction, m.editable_by, m.description, i, STARTER_METRIC_CATEGORIES[m.name] ?? "other");
    ids.set(m.name, Number(r.lastInsertRowid));
  });
  const id = (n: string) => ids.get(n)!;
  const insR = db().prepare("INSERT INTO rules (tenant_id, name, condition_json, points, flag, sort_order, recommendation, raise_alert) VALUES (?,?,?,?,?,?,?,?)");
  // rules that flag Amber/Red raise alerts
  STARTER_RULES.forEach((r, i) => insR.run(tenantId, r.name, JSON.stringify(r.cond(id)), r.points, r.flag, i, r.recommendation, r.flag !== "none" ? 1 : 0));
  // trend alert: no points, no condition; fires when the health score falls 20+ points within 7 days
  db().prepare(
    `INSERT INTO rules (tenant_id, name, condition_json, points, flag, sort_order, recommendation, raise_alert, kind, drop_points, lookback_days)
     VALUES (?, ?, ?, 0, 'red', ?, ?, 1, 'score_drop', 20, 7)`
  ).run(tenantId, "Sharp health drop: 20+ points in 7 days", JSON.stringify({ type: "group", op: "AND", children: [] }), STARTER_RULES.length,
    "Investigate adoption and support issues; schedule a recovery call within 48 hours.");
}
