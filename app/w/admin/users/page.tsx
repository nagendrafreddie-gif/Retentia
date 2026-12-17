import Link from "next/link";
import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { lookups } from "@/lib/queries";
import { PageHeader, Pill } from "@/components/ui";
import { ActionForm, PasswordInput, Submit } from "@/components/forms";
import { createUserAction } from "@/app/actions/org";
import type { User } from "@/lib/types";
import { CountrySelect } from "@/components/country-select";
import { countryCode } from "@/lib/countries";
import { lockedUntil, lockTime } from "@/lib/login-guard";

type Row = User & { role: string | null; bu: string | null; accounts: number; reports: number; grants: number };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  const users = db().prepare(
    `SELECT u.*, r.name role, b.name bu,
      (SELECT COUNT(*) FROM accounts a WHERE a.owner_id = u.id) accounts,
      (SELECT COUNT(*) FROM users x WHERE x.reports_to = u.id) reports,
      (SELECT COUNT(*) FROM user_bu_grants g WHERE g.user_id = u.id) + (SELECT COUNT(*) FROM user_account_grants g WHERE g.user_id = u.id) grants
     FROM users u LEFT JOIN roles r ON r.id = u.role_id LEFT JOIN business_units b ON b.id = u.bu_id
     WHERE u.tenant_id = ? ORDER BY u.name`
  ).all(t) as Row[];
  const { roles, bus } = lookups(t);
  const active = users.filter((u) => u.status === "active");

  // build org tree (unlimited depth)
  const children = new Map<number | null, Row[]>();
  const ids = new Set(users.map((u) => u.id));
  users.forEach((u) => {
    const k = u.reports_to && ids.has(u.reports_to) ? u.reports_to : null;
    children.set(k, [...(children.get(k) ?? []), u]);
  });
  const Tree = ({ parent, depth }: { parent: number | null; depth: number }): React.ReactNode =>
    (children.get(parent) ?? []).map((u) => (
      <div key={u.id}>
        <div className="flex items-center gap-2 border-b border-slate-100 py-1.5 text-sm" style={{ paddingLeft: depth * 22 }}>
          <span className="text-slate-300">{depth > 0 ? "└" : "•"}</span>
          <Link href={`/w/admin/users/${u.id}`} className={`link font-medium ${u.status !== "active" ? "line-through opacity-60" : ""}`}>{u.name}</Link>
          <span className="text-xs text-slate-500">{u.designation ?? u.role ?? "No role"}{u.bu ? ` · ${u.bu}` : ""}</span>
          {u.country && <span title={u.country}><Pill>{countryCode(u.country) ?? u.country}</Pill></span>}
          {u.is_company_admin ? <Pill tone="indigo">Admin</Pill> : null}
          {u.status !== "active" && <Pill tone="rose">Disabled</Pill>}
          {lockedUntil(u.email) && <Link href={`/w/admin/users/${u.id}`}><Pill tone="amber">Locked until {lockTime(lockedUntil(u.email)!)}</Pill></Link>}
          <span className="ml-auto text-xs text-slate-400">{u.accounts} accts · {u.reports} reports{u.grants ? ` · ${u.grants} extra access` : ""}</span>
        </div>
        <Tree parent={u.id} depth={depth + 1} />
      </div>
    ));

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Users & Access" subtitle={`${active.length} of ${ctx.tenant.seat_limit} seats used (${ctx.tenant.plan_tier} plan)`} />
      {deleted && (
        <div role="status" className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <strong>{deleted}</strong> was deleted. A backup taken just before is in the archives folder.
        </div>
      )}
      <div className="card">
        <h2 className="h2 mb-3">Add user</h2>
        {roles.length === 0 && <p className="mb-3 text-sm text-amber-700">Tip: create Roles and Business Units first under <Link className="link" href="/w/admin/org">Roles &amp; Business Units</Link>.</p>}
        <ActionForm action={createUserAction} resetOnSuccess className="grid gap-3 md:grid-cols-4">
          <div><label className="label">Name</label><input name="name" required className="input" /></div>
          <div><label className="label">Email</label><input name="email" type="email" required className="input" /></div>
          <div><label className="label">Role</label><select name="role_id" className="input"><option value="">—</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
          <div><label className="label">Business Unit</label><select name="bu_id" className="input"><option value="">—</option>{bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></div>
          <div><label className="label">Designation</label><input name="designation" maxLength={100} placeholder="e.g. Senior CSM" className="input" /></div>
          <div><label className="label" htmlFor="new-user-country">Location / Country</label><CountrySelect id="new-user-country" /></div>
          <div><label className="label">Reports to</label><select name="reports_to" className="input"><option value="">— (top of hierarchy)</option>{active.map((u) => <option key={u.id} value={u.id}>{u.name}{u.role ? ` (${u.role})` : ""}</option>)}</select></div>
          <PasswordInput name="password" label="Password (blank = generate)" type="text" optional autoComplete="off" />
          <div className="flex items-end gap-2 pb-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_company_admin" /> Company Admin</label></div>
          <div className="flex items-end"><Submit>Add user</Submit></div>
        </ActionForm>
      </div>
      <div className="card">
        <h2 className="h2 mb-3">Reporting hierarchy</h2>
        {users.length === 0 ? <p className="muted">No users.</p> : <Tree parent={null} depth={0} />}
      </div>
    </div>
  );
}
