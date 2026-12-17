import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tenantMetrics } from "@/lib/accounts";
import { describeNode, metricOptions } from "@/lib/metric-utils";
import { PageHeader } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { RuleEditor } from "@/components/rule-builder";
import { RuleRow } from "@/components/rule-row";
import { recalcAllAction } from "@/app/actions/accounts";
import type { ConditionNode, Explain, Rule } from "@/lib/types";

export default async function RulesPage() {
  const ctx = await requireTenantAdmin();
  const metrics = tenantMetrics(ctx.tenant.id);
  const mm = new Map(metrics.map((m) => [m.id, m]));
  const rb = metrics.map((m) => ({ id: m.id, name: m.name, format: m.format, options: metricOptions(m) }));
  const rules = db().prepare("SELECT * FROM rules WHERE tenant_id = ? ORDER BY sort_order, id").all(ctx.tenant.id) as Rule[];
  const hits = new Map<number, number>();
  (db().prepare("SELECT explain_json FROM accounts WHERE tenant_id = ? AND explain_json IS NOT NULL").all(ctx.tenant.id) as { explain_json: string }[])
    .forEach((a) => {
      const ex = JSON.parse(a.explain_json) as Explain;
      [...ex.fired, ...(ex.trend ?? [])].forEach((f) => hits.set(f.ruleId, (hits.get(f.ruleId) ?? 0) + 1));
    });
  const t = ctx.tenant;
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title="Health Rules"
        subtitle={`Every account starts at ${t.base_score}. Fired rules add/deduct points. Green ≥ ${t.green_min}, Amber ≥ ${t.yellow_min}, else Red. A rule flag can force Amber/Red regardless of score. Missing data never fires a condition.`}
        actions={<ActionForm action={recalcAllAction}><Submit className="btn-secondary" pendingText="Recalculating…">Recalculate All Scores</Submit></ActionForm>}
      />
      <div className="card">
        <h2 className="h2 mb-3">New rule</h2>
        <RuleEditor metrics={rb} />
      </div>
      <div className="card">
        <h2 className="h2 mb-1">Rules ({rules.length})</h2>
        {rules.length === 0 && <p className="muted">No rules yet.</p>}
        {rules.map((r) => {
          let cond: ConditionNode;
          try { cond = JSON.parse(r.condition_json); } catch { cond = { type: "group", op: "AND", children: [] }; }
          return (
            <RuleRow key={r.id} metrics={rb} hits={hits.get(r.id) ?? 0} text={describeNode(cond, mm)}
              rule={{ id: r.id, name: r.name, points: r.points, flag: r.flag, active: !!r.active, condition: cond, recommendation: r.recommendation ?? "", raise_alert: !!r.raise_alert,
                kind: r.kind ?? "metric", drop_points: r.drop_points, lookback_days: r.lookback_days }} />
          );
        })}
      </div>
    </div>
  );
}
