import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { lookups } from "@/lib/queries";
import { subtreeUserIds } from "@/lib/scope";
import { PageHeader, Pill } from "@/components/ui";
import { ActionForm, Submit } from "@/components/forms";
import { deleteUserAction, offboardUserAction, resetUserPasswordAction, unlockUserAction, setUserGrantsAction, setUserStatusAction, updateUserAction } from "@/app/actions/org";
import type { User } from "@/lib/types";
import { CountrySelect } from "@/components/country-select";
import { USER_DELETE_REASONS } from "@/lib/constants";
import { lockedUntil, lockTime } from "@/lib/login-guard";

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  const id = Number((await params).id);
  const u = db().prepare("SELECT * FROM users WHERE id = ? AND tenant_id = ?").get(id, t) as User | undefined;
  if (!u) notFound();
  const { users, roles, bus } = lookups(t);
  const below = new Set(subtreeUserIds(t, id));
  const managerOptions = users.filter((x) => x.status === "active" && !below.has(x.id));
  const accounts = db().prepare("SELECT id, name FROM accounts WHERE tenant_id = ? ORDER BY name").all(t) as { id: number; name: string }[];
  const buGrants = new Set((db().prepare("SELECT bu_id FROM user_bu_grants WHERE user_id = ?").all(id) as { bu_id: number }[]).map((r) => r.bu_id));
  const accGrants = new Set((db().prepare("SELECT account_id FROM user_account_grants WHERE user_id = ?").all(id) as { account_id: number }[]).map((r) => r.account_id));
  const owned = (db().prepare("SELECT COUNT(*) c FROM accounts WHERE owner_id = ?").get(id) as { c: number }).c;
  const directs = db().prepare("SELECT name FROM users WHERE reports_to = ? ORDER BY name").all(id) as { name: string }[];
  const manager = u.reports_to ? users.find((x) => x.id === u.reports_to) : undefined;
  const subtreeAccounts = (db().prepare(`SELECT COUNT(*) c FROM accounts WHERE tenant_id = ? AND owner_id IN (${[...below].map(() => "?").join(",")})`).get(t, ...below) as { c: number }).c;

  return (
    <div className="max-w-5xl space-y-6">
      <div className="text-sm"><Link href="/w/admin/users" className="link">← Users &amp; Access</Link></div>
      <PageHeader
        title={u.name}
        subtitle={`${u.email} · owns ${owned} account(s) · ${directs.length} direct report(s) · sees ${subtreeAccounts} account(s) via hierarchy`}
        actions={
          <>
            <ActionForm action={setUserStatusAction.bind(null, id, u.status === "active" ? "disabled" : "active")}>
              <Submit className="btn-secondary">{u.status === "active" ? "Disable (no transfer)" : "Enable"}</Submit>
            </ActionForm>
            {lockedUntil(u.email) && <ActionForm action={unlockUserAction.bind(null, id)}><Submit className="btn-primary">Unlock sign-in</Submit></ActionForm>}
            <ActionForm action={resetUserPasswordAction.bind(null, id)}><Submit className="btn-secondary">Reset password</Submit></ActionForm>
          </>
        }
      />
      <div className="flex gap-2">
        {u.status === "active" ? <Pill tone="emerald">Active</Pill> : <Pill tone="rose">Disabled</Pill>}
        {u.is_company_admin ? <Pill tone="indigo">Company Admin</Pill> : null}
        {lockedUntil(u.email) && <Pill tone="amber">Sign-in locked until {lockTime(lockedUntil(u.email)!)} after too many wrong passwords</Pill>}
      </div>

      <div className="card">
        <h2 className="h2 mb-3">Profile &amp; reporting line</h2>
        <ActionForm action={updateUserAction.bind(null, id)} className="grid gap-3 md:grid-cols-3">
          <div><label className="label">Name</label><input name="name" defaultValue={u.name} className="input" required /></div>
          <div><label className="label">Email</label><input name="email" type="email" defaultValue={u.email} className="input" required /></div>
          <div><label className="label">Role</label><select name="role_id" defaultValue={u.role_id ?? ""} className="input"><option value="">—</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
          <div><label className="label">Primary Business Unit</label><select name="bu_id" defaultValue={u.bu_id ?? ""} className="input"><option value="">—</option>{bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></div>
          <div><label className="label">Designation</label><input name="designation" defaultValue={u.designation ?? ""} maxLength={100} className="input" /></div>
          <div><label className="label" htmlFor="user-country">Location / Country</label><CountrySelect id="user-country" defaultValue={u.country} /></div>
          <div><label className="label">Reports to</label><select name="reports_to" defaultValue={u.reports_to ?? ""} className="input"><option value="">— (top of hierarchy)</option>{managerOptions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <div className="flex items-end pb-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_company_admin" defaultChecked={!!u.is_company_admin} /> Company Admin</label></div>
          <div className="md:col-span-3"><Submit>Save</Submit></div>
        </ActionForm>
        {directs.length > 0 && <p className="muted mt-3">Direct reports: {directs.map((d) => d.name).join(", ")}</p>}
      </div>

      <div className="card">
        <h2 className="h2">Additional access (cross-scope)</h2>
        <p className="muted mb-3">On top of their own book and reporting subtree. Use for attrition coverage, peer backup or pod collaboration. Hold Ctrl/Cmd to select several.</p>
        <ActionForm action={setUserGrantsAction.bind(null, id)} className="grid gap-4 md:grid-cols-2">
          <div><label className="label">Extra Business Units / Teams</label>
            <select name="bu_ids" multiple defaultValue={[...buGrants].map(String)} className="input h-48">
              {bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
            <p className="mt-1 text-xs text-slate-500">Granting a parent unit also covers all of its sub-units.</p></div>
          <div><label className="label">Specific accounts</label>
            <select name="account_ids" multiple defaultValue={[...accGrants].map(String)} className="input h-48">
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select></div>
          <div className="md:col-span-2"><Submit>Save additional access</Submit></div>
        </ActionForm>
      </div>

      <div className="card">
        <h2 className="h2">Transfer accounts &amp; direct reports</h2>
        <p className="muted mb-3">
          Moves all {owned} owned account(s) and {directs.length} direct report(s) to another person in one step, for example on a promotion,
          a move to another team or project, leave or training. {u.name.split(" ")[0]} stays a user unless you tick Disable. Logged in the Company Audit Log.
        </p>
        <ActionForm action={offboardUserAction.bind(null, id)} className="flex flex-wrap items-end gap-3">
          <div className="w-72"><label className="label" htmlFor="successor">Transfer to</label>
            <select id="successor" name="to_user_id" required className="input"><option value="">Select…</option>
              {manager && manager.status === "active" && <option value={manager.id}>{manager.name} (reporting manager)</option>}
              {users.filter((x) => x.status === "active" && x.id !== id && x.id !== manager?.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select></div>
          <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="move_grants" defaultChecked /> Also move additional access</label>
          <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="disable" /> Disable {u.name.split(" ")[0]} afterwards</label>
          <Submit className="btn-secondary">Transfer</Submit>
        </ActionForm>
      </div>

      <div className="card border-rose-200">
        <h2 className="h2 text-rose-700">Delete user</h2>
        {owned || directs.length ? (
          <p className="text-sm text-slate-600">
            {u.name.split(" ")[0]} still has {owned} account(s) and {directs.length} direct report(s). Transfer them above first; then you can delete.
            {manager ? ` If no one else can take them yet, transfer them to the reporting manager, ${manager.name}.` : ""}
          </p>
        ) : (
          <>
            <p className="muted mb-3">
              Removes {u.name} and their sign-in email from the system. A backup is taken first. The audit log keeps their name as
              &quot;deleted user&quot;. This cannot be undone from the app.
            </p>
            <ActionForm action={deleteUserAction.bind(null, id)} className="grid gap-3 md:grid-cols-3">
              <div><label className="label" htmlFor="del-reason">Reason</label>
                <select id="del-reason" name="reason" required className="input" defaultValue="">
                  <option value="" disabled>Select…</option>
                  {USER_DELETE_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select></div>
              <div><label className="label" htmlFor="del-other">Details (required for Other)</label>
                <input id="del-other" name="reason_other" maxLength={300} className="input" /></div>
              <div><label className="label" htmlFor="del-confirm">Type {u.email} to confirm</label>
                <input id="del-confirm" name="confirm" required autoComplete="off" className="input" /></div>
              <div className="md:col-span-3"><Submit className="btn-danger" pendingText="Backing up and deleting…">Delete user</Submit></div>
            </ActionForm>
          </>
        )}
      </div>
    </div>
  );
}
