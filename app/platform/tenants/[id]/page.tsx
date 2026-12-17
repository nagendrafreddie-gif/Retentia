import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader, Pill, fmtDate } from "@/components/ui";
import { ActionForm, Submit, ConfirmSubmit } from "@/components/forms";
import {
  createCompanyAdminAction, inspectTenantAction, platformResetPasswordAction, platformSetUserStatusAction, platformUpdateUserAction, platformUnlockUserAction,
  setCompanyAdminFlagAction, setTenantStatusAction, updateTenantAction, deleteTenantNowAction,
} from "@/app/actions/platform";
import { PLAN_TIERS } from "@/lib/constants";
import { PlanSeatFields } from "@/components/plan-seat-fields";
import { deletionDue } from "@/lib/retention";
import { lockedUntil, lockTime } from "@/lib/login-guard";
import type { Tenant, User } from "@/lib/types";

export default async function TenantDetail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const t = db().prepare("SELECT * FROM tenants WHERE id = ?").get(id) as Tenant | undefined;
  if (!t) notFound();
  const users = db().prepare("SELECT * FROM users WHERE tenant_id = ? ORDER BY is_company_admin DESC, name").all(id) as User[];
  const admins = users.filter((u) => u.is_company_admin);
  const others = users.filter((u) => !u.is_company_admin && u.status === "active");
  const seatsUsed = users.filter((u) => u.status === "active").length;
  const counts = db().prepare(
    "SELECT (SELECT COUNT(*) FROM accounts WHERE tenant_id = ?) accounts, (SELECT COUNT(*) FROM metrics WHERE tenant_id = ?) metrics, (SELECT COUNT(*) FROM rules WHERE tenant_id = ?) rules"
  ).get(id, id, id) as { accounts: number; metrics: number; rules: number };
  const plans = PLAN_TIERS.includes(t.plan_tier) ? PLAN_TIERS : [...PLAN_TIERS, t.plan_tier];

  return (
    <div className="max-w-5xl space-y-6">
      <div className="text-sm"><Link href="/platform" className="link">← Companies</Link></div>
      <PageHeader
        title={t.name}
        subtitle={`Created ${fmtDate(t.created_at)} · ${counts.accounts} accounts · ${counts.metrics} metrics · ${counts.rules} rules`}
        actions={
          <>
            <form action={inspectTenantAction.bind(null, id)}><button className="btn-primary">Inspect workspace →</button></form>
            {t.status === "active" ? (
              <form action={setTenantStatusAction.bind(null, id, "suspended")}><ConfirmSubmit>Suspend company</ConfirmSubmit></form>
            ) : (
              <form action={setTenantStatusAction.bind(null, id, "active")}><button className="btn-secondary">Activate company</button></form>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        {t.status === "active" ? <Pill tone="emerald">Active</Pill> : <Pill tone="rose">Suspended: users cannot sign in</Pill>}
        <span className="text-sm text-slate-600">
          {t.status === "suspended"
            ? deletionDue(t)
              ? <>Suspended {fmtDate(t.suspended_at)}. All its data will be <strong>deleted on {fmtDate(deletionDue(t)!)}</strong> ({t.retention_days} days), after an automatic backup.</>
              : "No delete-after period is set: the data is kept until you delete it."
            : t.retention_days != null ? `If suspended, its data is deleted ${t.retention_days} days later (after an automatic backup).` : "No delete-after period set."}
        </span>
      </div>

      <div className="card">
        <h2 className="h2 mb-3">Company profile &amp; plan</h2>
        <ActionForm action={updateTenantAction.bind(null, id)} className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="md:col-span-2"><label className="label">Company name</label><input name="name" defaultValue={t.name} className="input" required /></div>
          <PlanSeatFields plans={plans} plan={t.plan_tier} seats={t.seat_limit} seatsUsed={seatsUsed} idPrefix="t" />
          <div><label className="label" htmlFor="retention">Delete after suspended (days)</label>
            <input id="retention" name="retention_days" type="number" min={1} max={3650} defaultValue={t.retention_days ?? ""} placeholder="keep" className="input" /></div>

          <div className="md:col-span-5"><Submit>Save</Submit></div>
        </ActionForm>
      </div>

      <div className="card">
        <h2 className="h2 mb-3">Company Admins</h2>
        <table className="table mb-4">
          <thead><tr><th>Name</th><th>Email</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {admins.map((u) => (
              <tr key={u.id}>
                <td>
                  <details className="group">
                    <summary className="cursor-pointer list-none">
                      {u.name} <span className="link ml-1 text-xs group-open:hidden">Edit</span>
                    </summary>
                    <ActionForm action={platformUpdateUserAction.bind(null, id, u.id)} className="mt-2 w-72 space-y-2">
                      <div><label className="label" htmlFor={`adm-name-${u.id}`}>Name</label>
                        <input id={`adm-name-${u.id}`} name="name" defaultValue={u.name} required maxLength={100} className="input" /></div>
                      <div><label className="label" htmlFor={`adm-email-${u.id}`}>Sign-in email</label>
                        <input id={`adm-email-${u.id}`} name="email" type="email" defaultValue={u.email} required className="input" /></div>
                      <p className="text-xs text-slate-500">Changing the email signs them out; they sign in again with the new email and the same password.</p>
                      <Submit className="btn-secondary">Save</Submit>
                    </ActionForm>
                  </details>
                </td>
                <td>{u.email}</td>
                <td>{u.status === "active" ? <Pill tone="emerald">Active</Pill> : <Pill tone="rose">Disabled</Pill>}
                  {lockedUntil(u.email) && <div className="mt-1"><Pill tone="amber">Locked until {lockTime(lockedUntil(u.email)!)}</Pill></div>}</td>
                <td>
                  <div className="flex flex-wrap justify-end gap-2">
                    <ActionForm action={platformSetUserStatusAction.bind(null, id, u.id, u.status === "active" ? "disabled" : "active")}>
                      <Submit className="btn-secondary">{u.status === "active" ? "Disable" : "Enable"}</Submit>
                    </ActionForm>
                    {lockedUntil(u.email) && (
                      <ActionForm action={platformUnlockUserAction.bind(null, id, u.id)}>
                        <Submit className="btn-primary">Unlock</Submit>
                      </ActionForm>
                    )}
                    <ActionForm action={platformResetPasswordAction.bind(null, id, u.id)}>
                      <Submit className="btn-secondary">Reset password</Submit>
                    </ActionForm>
                    <ActionForm action={setCompanyAdminFlagAction.bind(null, id)}>
                      <input type="hidden" name="user_id" value={u.id} /><input type="hidden" name="on" value="0" />
                      <Submit className="btn-ghost">Revoke admin</Submit>
                    </ActionForm>
                  </div>
                </td>
              </tr>
            ))}
            {admins.length === 0 && <tr><td colSpan={4} className="text-slate-500">No Company Admin. Create or assign one below.</td></tr>}
          </tbody>
        </table>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-semibold">Create new Company Admin</h3>
            <ActionForm action={createCompanyAdminAction.bind(null, id)} resetOnSuccess className="space-y-2">
              <input name="name" placeholder="Full name" required className="input" />
              <input name="email" type="email" placeholder="Email" required className="input" />
              <Submit>Create admin</Submit>
            </ActionForm>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Promote an existing user</h3>
            <ActionForm action={setCompanyAdminFlagAction.bind(null, id)} className="space-y-2">
              <select name="user_id" className="input" required>
                <option value="">Select user…</option>
                {others.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
              </select>
              <input type="hidden" name="on" value="1" />
              <Submit className="btn-secondary">Assign as Company Admin</Submit>
            </ActionForm>
          </div>
        </div>
      </div>
      <div className="card border-rose-200">
        <h2 className="h2 mb-1 text-rose-700">Delete company and all its data now</h2>
        <p className="mb-3 text-sm text-slate-600">
          Deletes {t.name}, its {users.length} user(s), {counts.accounts} account(s), metrics, rules, history and company audit log, without waiting
          for the delete-after period. A verified backup of everything is taken first and kept in the archives folder; if the backup fails, nothing is deleted.
          This cannot be undone from the app.
        </p>
        <ActionForm action={deleteTenantNowAction.bind(null, id)} className="flex flex-wrap items-end gap-2">
          <div><label className="label" htmlFor="confirm-name">Type the company name to confirm</label>
            <input id="confirm-name" name="confirm_name" required autoComplete="off" placeholder={t.name} className="input w-72" /></div>
          <Submit className="btn-danger" pendingText="Backing up and deleting…">Back up and delete now</Submit>
        </ActionForm>
      </div>
    </div>
  );
}
