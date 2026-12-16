import Link from "next/link";
import { db } from "@/lib/db";
import { PageHeader, Pill, Empty, fmtDate } from "@/components/ui";
import { ActionForm, PasswordInput, Submit } from "@/components/forms";
import { createTenantAction } from "@/app/actions/platform";
import type { Tenant } from "@/lib/types";
import { PLAN_TIERS } from "@/lib/constants";
import { deletionDue } from "@/lib/retention";



export default async function PlatformHome({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const tenants = db().prepare(
    `SELECT t.*,
      (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.status = 'active') AS seats_used,
      (SELECT COUNT(*) FROM accounts a WHERE a.tenant_id = t.id) AS accounts,
      (SELECT group_concat(email, ', ') FROM users u WHERE u.tenant_id = t.id AND u.is_company_admin = 1) AS admins
     FROM tenants t ORDER BY t.created_at DESC`
  ).all() as (Tenant & { seats_used: number; accounts: number; admins: string | null })[];

  return (
    <div className="max-w-6xl">
      <PageHeader title="Companies" subtitle="Onboard, configure, suspend and inspect customer workspaces." />
      {deleted && (
        <div role="status" className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <strong>{deleted}</strong> and all its data were deleted. A backup taken just before is in the archives folder (see the Platform Audit Log).
        </div>
      )}
      <div className="card mb-6">
        <h2 className="h2 mb-3">Onboard a new company</h2>
        <ActionForm action={createTenantAction} resetOnSuccess className="grid grid-cols-1 gap-3 md:grid-cols-6">
          <div className="md:col-span-2"><label className="label">Company name</label><input name="name" required className="input" /></div>
          <div><label className="label">Plan tier</label>
            <select name="plan_tier" className="input">{PLAN_TIERS.map((p) => <option key={p}>{p}</option>)}</select></div>
          <div><label className="label">Seat limit</label><input name="seat_limit" type="number" min={1} defaultValue={10} className="input" required /></div>
          <div className="md:col-span-2"><label className="label" htmlFor="new-retention">Delete data after suspended for (days)</label>
            <input id="new-retention" name="retention_days" type="number" min={1} max={3650} defaultValue={30} className="input" />
            <p className="mt-1 text-xs text-slate-500">As agreed with the client. Blank = keep until you delete it.</p></div>
          <div className="md:col-span-2"><label className="label">Company Admin name</label><input name="admin_name" required className="input" /></div>
          <div className="md:col-span-2"><label className="label">Company Admin email</label><input name="admin_email" type="email" required className="input" /></div>
          <div className="md:col-span-2"><PasswordInput name="admin_password" label="Initial password (blank = generate)" type="text" optional autoComplete="off" /></div>
          <div className="md:col-span-6"><Submit>Create company</Submit>
            <span className="muted ml-3">A starter metric registry and rule set is created; the Company Admin can change all of it.</span></div>
        </ActionForm>
      </div>

      {tenants.length === 0 ? (
        <Empty>No companies yet. Onboard your first customer above.</Empty>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead><tr><th>Company</th><th>Status</th><th>Plan</th><th>Seats</th><th>Accounts</th><th>Company Admins</th><th>Created</th></tr></thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td><Link className="link font-medium" href={`/platform/tenants/${t.id}`}>{t.name}</Link><div className="text-xs text-slate-400">{t.slug}</div></td>
                  <td>{t.status === "active" ? <Pill tone="emerald">Active</Pill> : <Pill tone="rose">Suspended</Pill>}
                    {deletionDue(t) && <div className="mt-1 text-xs text-rose-600">Data deleted {fmtDate(deletionDue(t)!)}</div>}</td>
                  <td>{t.plan_tier}</td>
                  <td className={t.seats_used >= t.seat_limit ? "font-semibold text-rose-600" : ""}>{t.seats_used} / {t.seat_limit}</td>
                  <td>{t.accounts}</td>
                  <td className="max-w-xs truncate text-xs">{t.admins ?? "—"}</td>
                  <td className="text-xs">{fmtDate(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
