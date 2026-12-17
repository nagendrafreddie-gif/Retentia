import { requireTenant } from "@/lib/auth";
import { lookups } from "@/lib/queries";
import { activeAlertCounts, scopedAlerts } from "@/lib/alerts";
import { CATEGORY_LABEL, METRIC_CATEGORIES } from "@/lib/categories";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader, Empty } from "@/components/ui";
import { AlertsTable } from "@/components/alerts-table";

type SP = { status?: string; severity?: string; owner?: string; bu?: string; category?: string; kind?: string };

export default async function AlertsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await requireTenant();
  const sp = await searchParams;
  const { users, bus } = lookups(ctx.tenant.id);
  const rows = scopedAlerts(ctx, sp);
  const counts = activeAlertCounts(ctx);
  const active = Object.values(sp).some((v) => v);
  return (
    <div className="max-w-7xl space-y-5">
      <PageHeader
        title="Alerts"
        subtitle={`Early warnings raised by health rules and score drops on the accounts in your view. ${counts.total} need action (${counts.red} Red · ${counts.yellow} Amber · ${counts.info} Info). Resolving or suppressing needs a reason; an alert closes by itself when its rule stops firing.`}
      />
      <FilterBar active={active} clearHref="/w/alerts">
        <select name="status" defaultValue={sp.status ?? ""} className="input w-48" aria-label="Status">
          <option value="">Open + Acknowledged</option><option value="open">Open</option><option value="acknowledged">Acknowledged</option>
          <option value="suppressed">Suppressed</option><option value="resolved">Resolved</option><option value="all">All statuses</option>
        </select>
        <select name="severity" defaultValue={sp.severity ?? ""} className="input w-36" aria-label="Severity">
          <option value="">All severities</option><option value="red">Red</option><option value="amber">Amber</option><option value="info">Info</option>
        </select>
        <select name="owner" defaultValue={sp.owner ?? ""} className="input w-44" aria-label="Owner">
          <option value="">All owners</option><option value="none">Unassigned</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select name="bu" defaultValue={sp.bu ?? ""} className="input w-52" aria-label="Business unit">
          <option value="">All business units</option><option value="none">No unit</option>
          {bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        <select name="category" defaultValue={sp.category ?? ""} className="input w-40" aria-label="Category">
          <option value="">All categories</option>
          {METRIC_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          <option value="none">None (score drops)</option>
        </select>
        <select name="kind" defaultValue={sp.kind ?? ""} className="input w-36" aria-label="Type">
          <option value="">All types</option><option value="rule">Rule alerts</option><option value="score_drop">Score drops</option>
        </select>
      </FilterBar>
      {rows.length === 0 ? <Empty>{active ? "No alerts match these filters." : "No open alerts in your view. 🎉"}</Empty> : (
        <div className="card p-0">
          <AlertsTable rows={rows} />
          {rows.length >= 500 && <p className="muted px-5 pb-4">Showing the first 500. Narrow the filters to see more.</p>}
        </div>
      )}
    </div>
  );
}
