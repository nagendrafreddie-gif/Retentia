import { requireTenantAdmin } from "@/lib/auth";
import { tenantMetrics } from "@/lib/accounts";
import { lookups } from "@/lib/queries";
import { PageHeader } from "@/components/ui";
import { Importer } from "@/components/importer";

export default async function ImportPage() {
  const ctx = await requireTenantAdmin();
  const { users, bus } = lookups(ctx.tenant.id);
  const metrics = tenantMetrics(ctx.tenant.id).map((m) => ({ id: m.id, name: m.name, format: m.format }));
  return (
    <div className="max-w-6xl">
      <PageHeader
        title="Import Excel / CSV"
        subtitle="Upload .xlsx or .csv, map columns to account fields and metrics, then import. Files are parsed in your browser; nothing leaves this machine."
        actions={<a className="btn-secondary" href="/api/template">Download .xlsx Template</a>}
      />
      <Importer metrics={metrics} users={users.filter((u) => u.status === "active")} bus={bus} />
    </div>
  );
}
