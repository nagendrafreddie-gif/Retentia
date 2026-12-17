"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireTenantAdmin } from "@/lib/auth";
import { fieldLengthError, formulaError, lengthError, TEXT_LIMITS } from "@/lib/text-input";
import { audit } from "@/lib/audit";
import { rescoreMessage, rescoreTenant } from "@/lib/scoring";
import { comparatorsFor, isNumericFormat, metricOptions, nodeMetricIds } from "@/lib/metric-utils";
import { isMetricCategory } from "@/lib/categories";
import type { ActionResult, ConditionNode, Metric, MetricFormat, Rule } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const FORMATS: MetricFormat[] = ["percent", "number", "currency", "picklist", "boolean"];

function readMetricForm(fd: FormData) {
  const name = str(fd, "name");
  const format = str(fd, "format") as MetricFormat;
  if (!name) throw new Error("Metric name is required.");
  if (!FORMATS.includes(format)) throw new Error("Choose a format.");
  const kind = str(fd, "kind") === "qualitative" ? "qualitative" : "quantitative";
  const direction = str(fd, "direction") === "lower" ? "lower" : "higher";
  const editable_by = str(fd, "editable_by") === "csm" ? "csm" : "admin";
  const options = format === "picklist" ? str(fd, "options").split(/[\n,]/).map((s) => s.trim()).filter(Boolean) : [];
  if (format === "picklist" && options.length < 2) throw new Error("A picklist needs at least two options (comma or newline separated).");
  const category = str(fd, "category") || "other";
  if (!isMetricCategory(category)) throw new Error("Choose a category.");
  return { name, format, kind, direction, editable_by, options, description: str(fd, "description"), category };
}

export async function createMetricAction(_: ActionResult, fd: FormData): Promise<ActionResult & { metric?: Metric }> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  try {
    const m = readMetricForm(fd);
    if (db().prepare("SELECT 1 FROM metrics WHERE tenant_id = ? AND name = ?").get(ctx.tenant.id, m.name)) return { error: `Metric "${m.name}" already exists.` };
    const order = (db().prepare("SELECT COALESCE(MAX(sort_order), -1) + 1 n FROM metrics WHERE tenant_id = ?").get(ctx.tenant.id) as { n: number }).n;
    const r = db().prepare("INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, description, sort_order, category) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .run(ctx.tenant.id, m.name, m.kind, m.format, JSON.stringify(m.options), m.direction, m.editable_by, m.description, order, m.category);
    audit(ctx, "company", "metric.create", { ...m, options: m.options.join(", ") });
    revalidatePath("/w", "layout");
    const metric = db().prepare("SELECT * FROM metrics WHERE id = ?").get(r.lastInsertRowid) as Metric;
    return { ok: `Metric "${m.name}" created.`, metric };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function updateMetricAction(metricId: number, _: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const old = db().prepare("SELECT * FROM metrics WHERE id = ? AND tenant_id = ?").get(metricId, ctx.tenant.id) as Metric | undefined;
  if (!old) return { error: "Metric not found." };
  try {
    const m = readMetricForm(fd);
    if (db().prepare("SELECT 1 FROM metrics WHERE tenant_id = ? AND name = ? AND id != ?").get(ctx.tenant.id, m.name, metricId)) return { error: "Name already used." };
    const formatChanged = old.format !== m.format && !(isNumericFormat(old.format) && isNumericFormat(m.format));
    db().prepare("UPDATE metrics SET name=?, kind=?, format=?, options_json=?, direction=?, editable_by=?, description=?, category=? WHERE id = ? AND tenant_id = ?")
      .run(m.name, m.kind, m.format, JSON.stringify(m.options), m.direction, m.editable_by, m.description, m.category, metricId, ctx.tenant.id);
    let cleared = 0;
    if (formatChanged) cleared = db().prepare("DELETE FROM metric_values WHERE metric_id = ?").run(metricId).changes;
    else if (m.format === "picklist") {
      // drop stored values no longer in the option list
      const opts = m.options;
      const rows = db().prepare("SELECT account_id, value_text FROM metric_values WHERE metric_id = ?").all(metricId) as { account_id: number; value_text: string }[];
      for (const r of rows) if (!opts.includes(r.value_text)) cleared += db().prepare("DELETE FROM metric_values WHERE metric_id = ? AND account_id = ?").run(metricId, r.account_id).changes;
    }
    audit(ctx, "company", "metric.update", { metric: old.name, ...m, options: m.options.join(", "), values_cleared: cleared });
    const rs = await rescoreTenant(ctx.tenant.id);
    revalidatePath("/w", "layout");
    return { ok: `Saved.${cleared ? ` ${cleared} incompatible stored value(s) were cleared.` : ""} ${rescoreMessage(rs)}` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

function rulesUsingMetric(tenantId: number, metricId: number): string[] {
  const rules = db().prepare("SELECT * FROM rules WHERE tenant_id = ?").all(tenantId) as Rule[];
  return rules.filter((r) => { try { return nodeMetricIds(JSON.parse(r.condition_json)).has(metricId); } catch { return false; } }).map((r) => r.name);
}

export async function deleteMetricAction(metricId: number, _: ActionResult): Promise<ActionResult> {
  const ctx = await requireTenantAdmin();
  const m = db().prepare("SELECT * FROM metrics WHERE id = ? AND tenant_id = ?").get(metricId, ctx.tenant.id) as Metric | undefined;
  if (!m) return { error: "Not found." };
  const used = rulesUsingMetric(ctx.tenant.id, metricId);
  if (used.length) return { error: `Used by rule(s): ${used.join("; ")}. Edit or delete those rules first.` };
  db().prepare("DELETE FROM metrics WHERE id = ? AND tenant_id = ?").run(metricId, ctx.tenant.id);
  audit(ctx, "company", "metric.delete", { name: m.name });
  revalidatePath("/w", "layout");
  return { ok: "Deleted." };
}

export async function moveMetricAction(metricId: number, dir: -1 | 1) {
  const ctx = await requireTenantAdmin();
  const list = db().prepare("SELECT id FROM metrics WHERE tenant_id = ? ORDER BY sort_order, id").all(ctx.tenant.id) as { id: number }[];
  const i = list.findIndex((x) => x.id === metricId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  const up = db().prepare("UPDATE metrics SET sort_order = ? WHERE id = ?");
  db().transaction(() => list.forEach((x, k) => up.run(k, x.id)))();
  revalidatePath("/w", "layout");
}

// ---------- Rules ----------
function validateNode(node: ConditionNode, metrics: Map<number, Metric>, depth = 0): void {
  if (depth > 8) throw new Error("Rule nesting is too deep.");
  if (node.type === "group") {
    if (node.op !== "AND" && node.op !== "OR") throw new Error("Invalid group operator.");
    if (!node.children.length) throw new Error("Every group needs at least one condition.");
    node.children.forEach((c) => validateNode(c, metrics, depth + 1));
    return;
  }
  const m = metrics.get(node.metricId);
  if (!m) throw new Error("A condition references a metric that no longer exists.");
  if (!comparatorsFor(m.format).includes(node.cmp)) throw new Error(`Operator ${node.cmp} is not valid for ${m.name}.`);
  if (isNumericFormat(m.format)) {
    if (node.value === "" || !Number.isFinite(Number(node.value))) throw new Error(`Enter a number for ${m.name}.`);
    if (node.cmp === "between" && (node.value2 == null || node.value2 === "" || !Number.isFinite(Number(node.value2)))) throw new Error(`Enter both bounds for ${m.name}.`);
  } else if (m.format === "picklist") {
    if (!metricOptions(m).includes(node.value)) throw new Error(`Choose an option for ${m.name}.`);
  } else if (!["Yes", "No"].includes(node.value)) throw new Error(`Choose Yes or No for ${m.name}.`);
}

export async function saveRuleAction(ruleId: number | null, payload: { name: string; points: number; flag: string; active: boolean; condition: ConditionNode; recommendation?: string; raise_alert?: boolean;
  /** "score_drop": alert when health falls by drop_points (1-100) within lookback_days (1-365); no points, no condition */
  kind?: "metric" | "score_drop"; drop_points?: number; lookback_days?: number;
}): Promise<ActionResult> {
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  const metrics = new Map((db().prepare("SELECT * FROM metrics WHERE tenant_id = ?").all(t) as Metric[]).map((m) => [m.id, m]));
  const drop = payload.kind === "score_drop";
  if (payload.kind != null && payload.kind !== "metric" && !drop) return { error: "Invalid rule type." };
  try {
    if (!payload.name?.trim()) throw new Error("Rule name is required.");
    { const e = lengthError("Rule name", payload.name.trim()); if (e) throw new Error(e + "."); }
    if (!["none", "yellow", "red"].includes(payload.flag)) throw new Error("Invalid flag.");
    if (drop) {
      const x = Number(payload.drop_points), n = Number(payload.lookback_days);
      if (!Number.isInteger(x) || x < 1 || x > 100) throw new Error("The drop must be a whole number of points from 1 to 100.");
      if (!Number.isInteger(n) || n < 1 || n > 365) throw new Error("The period must be a whole number of days from 1 to 365.");
    } else {
      if (JSON.stringify(payload.condition ?? null).length > 20000) throw new Error("This rule has too many conditions.");
      if (!Number.isFinite(payload.points) || Math.abs(payload.points) > 1000) throw new Error("Points must be a number.");
      validateNode(payload.condition, metrics);
    }
  } catch (e) {
    return { error: (e as Error).message };
  }
  const recommendation = String(payload.recommendation ?? "").trim();
  { const e = lengthError("Recommended action", recommendation, TEXT_LIMITS.recommendation) ?? formulaError("Recommended action", recommendation); if (e) return { error: e.replace(/\.?$/, ".") }; }
  // a score-drop rule has no condition and gives no points; it always raises an alert
  const json = drop ? JSON.stringify({ type: "group", op: "AND", children: [] }) : JSON.stringify(payload.condition);
  const points = drop ? 0 : Math.round(payload.points);
  const kind = drop ? "score_drop" : "metric";
  const dropPoints = drop ? Number(payload.drop_points) : null, lookback = drop ? Number(payload.lookback_days) : null;
  // not given (older callers): rules that flag Amber/Red raise alerts
  const raise = drop || (payload.raise_alert ?? payload.flag !== "none") ? 1 : 0;
  if (ruleId) {
    const r = db().prepare("UPDATE rules SET name=?, condition_json=?, points=?, flag=?, active=?, recommendation=?, raise_alert=?, kind=?, drop_points=?, lookback_days=? WHERE id = ? AND tenant_id = ?")
      .run(payload.name.trim(), json, points, payload.flag, payload.active ? 1 : 0, recommendation, raise, kind, dropPoints, lookback, ruleId, t);
    if (!r.changes) return { error: "Rule not found." };
  } else {
    const order = (db().prepare("SELECT COALESCE(MAX(sort_order), -1) + 1 n FROM rules WHERE tenant_id = ?").get(t) as { n: number }).n;
    ruleId = Number(db().prepare("INSERT INTO rules (tenant_id, name, condition_json, points, flag, active, sort_order, recommendation, raise_alert, kind, drop_points, lookback_days) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .run(t, payload.name.trim(), json, points, payload.flag, payload.active ? 1 : 0, order, recommendation, raise, kind, dropPoints, lookback).lastInsertRowid);
  }
  audit(ctx, "company", "rule.save", { rule: payload.name, kind, ...(drop ? { drop_points: dropPoints, lookback_days: lookback } : { points }), flag: payload.flag, active: payload.active, recommendation, raise_alert: !!raise });
  const rs = await rescoreTenant(t);
  revalidatePath("/w", "layout");
  return { ok: rs.background ? `Rule saved. ${rescoreMessage(rs)}` : `Rule saved. ${rs.count} account score(s) recalculated.` };
}

export async function deleteRuleAction(ruleId: number) {
  const ctx = await requireTenantAdmin();
  const r = db().prepare("SELECT name FROM rules WHERE id = ? AND tenant_id = ?").get(ruleId, ctx.tenant.id) as { name: string } | undefined;
  if (!r) return;
  db().prepare("DELETE FROM rules WHERE id = ? AND tenant_id = ?").run(ruleId, ctx.tenant.id);
  audit(ctx, "company", "rule.delete", { rule: r.name });
  await rescoreTenant(ctx.tenant.id);
  revalidatePath("/w", "layout");
}

export async function toggleRuleAction(ruleId: number) {
  const ctx = await requireTenantAdmin();
  const r = db().prepare("SELECT name, active FROM rules WHERE id = ? AND tenant_id = ?").get(ruleId, ctx.tenant.id) as { name: string; active: number } | undefined;
  if (!r) return;
  db().prepare("UPDATE rules SET active = ? WHERE id = ?").run(r.active ? 0 : 1, ruleId);
  audit(ctx, "company", r.active ? "rule.deactivate" : "rule.activate", { rule: r.name });
  await rescoreTenant(ctx.tenant.id);
  revalidatePath("/w", "layout");
}

// ---------- Company settings ----------
export async function updateCompanySettingsAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  { const tooLong = fieldLengthError(fd); if (tooLong) return { error: tooLong }; } // H4: no oversized text
  const ctx = await requireTenantAdmin();
  const sched = str(fd, "report_schedule");
  if (!["daily", "weekly", "monthly"].includes(sched)) return { error: "Invalid schedule." };
  const n = (k: string, lo: number, hi: number) => {
    const v = Number(str(fd, k));
    if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`${k.replace(/_/g, " ")} must be between ${lo} and ${hi}.`);
    return Math.round(v);
  };
  try {
    const base = n("base_score", 0, 1000), green = n("green_min", 0, 1000), yellow = n("yellow_min", 0, 1000);
    if (yellow > green) return { error: "Amber threshold must be at or below the Green threshold." };
    const rw = n("renewal_window_days", 1, 730), stale = n("stale_days", 1, 365);
    db().prepare("UPDATE tenants SET report_schedule=?, base_score=?, green_min=?, yellow_min=?, renewal_window_days=?, stale_days=? WHERE id = ?")
      .run(sched, base, green, yellow, rw, stale, ctx.tenant.id);
    audit(ctx, "company", "settings.update", { report_schedule: sched, base_score: base, green_min: green, yellow_min: yellow, renewal_window_days: rw, stale_days: stale });
  } catch (e) {
    return { error: (e as Error).message };
  }
  const rs = await rescoreTenant(ctx.tenant.id);
  revalidatePath("/w", "layout");
  return { ok: `Settings saved. ${rescoreMessage(rs)}` };
}
