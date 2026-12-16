import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { AuditTable, type AuditRow } from "@/components/audit-table";

export default async function PlatformAudit({ searchParams }: { searchParams: Promise<{ tenant?: string; q?: string }> }) {
  const sp = await searchParams;
  const tenants = db().prepare("SELECT id, name FROM tenants ORDER BY name").all() as { id: number; name: string }[];
  const where = ["(l.scope = 'platform' OR l.via_impersonation = 1)"];
  const params: (string | number)[] = [];
  if (sp.tenant) { where.push("l.tenant_id = ?"); params.push(Number(sp.tenant)); }
  if (sp.q) { where.push("(l.action LIKE ? OR l.details LIKE ?)"); params.push(`%${sp.q}%`, `%${sp.q}%`); }
  const rows = db().prepare(
    `SELECT l.*, t.name tenant_name FROM audit_log l LEFT JOIN tenants t ON t.id = l.tenant_id
     WHERE ${where.join(" AND ")} ORDER BY l.id DESC LIMIT 500`
  ).all(...params) as AuditRow[];
  return (
    <div className="max-w-6xl">
      <PageHeader title="Platform Audit Log" subtitle="Every Super Admin action, including actions taken while inspecting a company workspace (latest 500)." />
      <FilterBar active={!!(sp.tenant || sp.q)} clearHref="/platform/audit">
        <select name="tenant" defaultValue={sp.tenant ?? ""} className="input w-56" aria-label="Company">
          <option value="">All companies</option>
          {tenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Search action or details" className="input w-64" aria-label="Search action or details" />
      </FilterBar>
      <AuditTable rows={rows} showTenant showAccount={false} />
    </div>
  );
}
