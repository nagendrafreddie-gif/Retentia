import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tenantMetrics } from "@/lib/accounts";
import { metricOptions, nodeMetricIds } from "@/lib/metric-utils";
import { PageHeader } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { MetricFields } from "@/components/metric-form";
import { MetricRow } from "@/components/metric-row";
import { createMetricAction } from "@/app/actions/config";
import type { Rule } from "@/lib/types";

export default async function MetricsPage() {
  const ctx = await requireTenantAdmin();
  const metrics = tenantMetrics(ctx.tenant.id);
  const counts = new Map((db().prepare("SELECT metric_id, COUNT(*) c FROM metric_values WHERE tenant_id = ? GROUP BY metric_id").all(ctx.tenant.id) as { metric_id: number; c: number }[]).map((r) => [r.metric_id, r.c]));
  const rules = db().prepare("SELECT condition_json FROM rules WHERE tenant_id = ?").all(ctx.tenant.id) as Pick<Rule, "condition_json">[];
  const usage = new Map<number, number>();
  rules.forEach((r) => { try { nodeMetricIds(JSON.parse(r.condition_json)).forEach((id) => usage.set(id, (usage.get(id) ?? 0) + 1)); } catch {} });
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Metric Registry" subtitle="The signals your organisation tracks. These drive import mapping, the rule builder, account views and the Excel template." />
      <div className="card">
        <h2 className="h2 mb-3">Add metric</h2>
        <ActionForm action={createMetricAction} resetOnSuccess>
          <MetricFields />
          <div className="mt-3"><Submit>Add metric</Submit></div>
        </ActionForm>
      </div>
      <div className="card">
        <h2 className="h2 mb-1">Metrics ({metrics.length})</h2>
        {metrics.length === 0 ? <p className="muted">No metrics defined.</p> : metrics.map((m) => (
          <MetricRow key={m.id} used={usage.get(m.id) ?? 0}
            m={{ id: m.id, name: m.name, kind: m.kind, format: m.format, direction: m.direction, editable_by: m.editable_by, options: metricOptions(m), description: m.description, values: counts.get(m.id) ?? 0, category: m.category }} />
        ))}
      </div>
    </div>
  );
}
