import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { AuditTable, type AuditRow } from "@/components/audit-table";

export default async function CompanyAudit({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const ctx = await requireTenantAdmin();
  const { q } = await searchParams;
  const params: (string | number)[] = [ctx.tenant.id];
  let extra = "";
  if (q) { extra = " AND (l.action LIKE ? OR l.details LIKE ? OR l.actor_email LIKE ?)"; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  const rows = db().prepare(
    `SELECT l.*, a.name account_name FROM audit_log l LEFT JOIN accounts a ON a.id = l.account_id
     WHERE l.scope = 'company' AND l.tenant_id = ?${extra} ORDER BY l.id DESC LIMIT 500`
  ).all(...params) as AuditRow[];
  return (
    <div className="max-w-6xl">
      <PageHeader title="Company Audit Log" subtitle="User, configuration, account and metric changes in this workspace (latest 500)." />
      <FilterBar active={!!q} clearHref="/w/admin/audit"><input name="q" defaultValue={q ?? ""} placeholder="Search action, details or user" className="input w-80" aria-label="Search action, details or user" /></FilterBar>
      <AuditTable rows={rows} />
    </div>
  );
}
