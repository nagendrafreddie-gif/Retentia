import { requireTenantAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { buTree } from "@/lib/bu";
import { countryCode } from "@/lib/countries";
import { PageHeader, Pill } from "@/components/ui";
import { ActionForm, Submit, ConfirmSubmit } from "@/components/forms";
import { CountrySelect } from "@/components/country-select";
import { createBuAction, createLookupAction, deleteLookupAction, renameLookupAction, updateBuAction } from "@/app/actions/org";

const SECTOR_SUGGESTIONS = [
  "Automobile", "Banking & Financial Services", "Consumer Goods", "Education", "Energy & Utilities", "Government",
  "Healthcare", "Insurance", "IT Sector", "Logistics", "Manufacturing", "Media & Telecom", "Pharma", "Retail", "SaaS / Software",
];

function RolesSection({ rows }: { rows: { id: number; name: string; n: number }[] }) {
  return (
    <div className="card">
      <h2 className="h2">Roles</h2>
      <p className="muted mb-3">e.g. CEO, COO, VP Customer Success, Director, Manager, Enterprise CSM, CS Specialist</p>
      <ActionForm action={createLookupAction.bind(null, "roles")} resetOnSuccess className="mb-4 flex gap-2">
        <input name="name" placeholder="Name (or several, comma separated)" className="input" required />
        <Submit>Add</Submit>
      </ActionForm>
      <table className="table">
        <thead><tr><th>Name</th><th>Users</th><th /></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <ActionForm action={renameLookupAction.bind(null, "roles", r.id)} className="flex gap-2">
                  <input name="name" defaultValue={r.name} className="input" required aria-label="Role name" />
                  <Submit className="btn-ghost">Rename</Submit>
                </ActionForm>
              </td>
              <td className="text-xs">{r.n}</td>
              <td className="text-right"><form action={deleteLookupAction.bind(null, "roles", r.id)}><ConfirmSubmit className="btn-ghost text-rose-600">Delete</ConfirmSubmit></form></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={3} className="text-slate-500">None yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export default async function OrgPage() {
  const ctx = await requireTenantAdmin();
  const t = ctx.tenant.id;
  const roles = db().prepare("SELECT r.id, r.name, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) n FROM roles r WHERE r.tenant_id = ? ORDER BY r.name").all(t) as { id: number; name: string; n: number }[];
  const tree = buTree(t);
  const usersBy = new Map((db().prepare("SELECT bu_id, COUNT(*) n FROM users WHERE tenant_id = ? AND bu_id IS NOT NULL GROUP BY bu_id").all(t) as { bu_id: number; n: number }[]).map((r) => [r.bu_id, r.n]));
  const accBy = new Map((db().prepare("SELECT bu_id, COUNT(*) n FROM accounts WHERE tenant_id = ? AND bu_id IS NOT NULL GROUP BY bu_id").all(t) as { bu_id: number; n: number }[]).map((r) => [r.bu_id, r.n]));
  const rollup = (id: number, m: Map<number, number>) => tree.filter((d) => d.id === id || d.path.includes(id)).reduce((s, d) => s + (m.get(d.id) ?? 0), 0);

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Roles & Business Units" subtitle="Define your own company's titles and internal teams. They populate every dropdown: users, account assignment, import mapping and filters." />
      <datalist id="sector-suggestions">{SECTOR_SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>

      <div className="card">
        <h2 className="h2">Internal Business Units / Teams</h2>
        <p className="muted mb-3">
          Model <strong>your own</strong> organisation: top-level units (e.g. Global CS) with regional or industry sub-units under them (e.g. EMEA CS Team, Healthcare Pod).
          Filtering on or granting access to a parent unit includes every sub-unit beneath it.
        </p>
        <p className="mb-3 rounded-md border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs text-slate-600">
          Looking to group a <strong>customer&apos;s</strong> parent company and its subsidiaries (e.g. Bluefin Logistics HQ → Germany, India, China)?
          That is a <strong>Parent / Child account hierarchy</strong>, set on each account under <a className="link" href="/w/accounts">Accounts</a> (Edit account → Customer account hierarchy).
        </p>
        <ActionForm action={createBuAction} resetOnSuccess className="mb-5 grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 md:grid-cols-5">
          <div className="md:col-span-2"><label className="label" htmlFor="bu-new-name">Unit name</label><input id="bu-new-name" name="name" placeholder="e.g. EMEA CS Team (comma separate for several)" className="input" required /></div>
          <div><label className="label" htmlFor="bu-new-parent">Parent unit</label>
            <select id="bu-new-parent" name="parent_bu_id" className="input"><option value="">— Top level</option>{tree.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></div>
          <div><label className="label" htmlFor="bu-new-country">Country</label><CountrySelect id="bu-new-country" emptyLabel="— Any" /></div>
          <div><label className="label" htmlFor="bu-new-sector">Industry / sector</label><input id="bu-new-sector" name="industry_sector" list="sector-suggestions" maxLength={60} placeholder="e.g. Pharma" className="input" /></div>
          <div className="md:col-span-5"><Submit>Add unit</Submit></div>
        </ActionForm>

        {tree.length === 0 ? <p className="muted">None yet.</p> : (
          <table className="table">
            <thead><tr><th>Unit</th><th>Tags</th><th className="text-right">Users</th><th className="text-right">Accounts</th><th /></tr></thead>
            <tbody>
              {tree.map((b) => {
                const below = new Set(tree.filter((d) => d.id === b.id || d.path.includes(b.id)).map((d) => d.id));
                const accTotal = rollup(b.id, accBy);
                const usersTotal = rollup(b.id, usersBy);
                return (
                  <tr key={b.id}>
                    <td style={{ paddingLeft: 12 + b.depth * 24 }}>
                      <span className="mr-1.5 text-slate-300">{b.depth ? "└" : "■"}</span>
                      <span className="font-medium">{b.name}</span>
                      <details className="mt-1">
                        <summary className="cursor-pointer text-xs text-indigo-600">Edit</summary>
                        <ActionForm action={updateBuAction.bind(null, b.id)} className="mt-2 grid w-[34rem] max-w-full gap-2 md:grid-cols-2">
                          <div><label className="label">Name</label><input name="name" defaultValue={b.name} className="input" required /></div>
                          <div><label className="label">Parent unit</label>
                            <select name="parent_bu_id" defaultValue={b.parent_bu_id ?? ""} className="input">
                              <option value="">— Top level</option>
                              {/* a unit cannot move under itself or its own sub-units */}
                              {tree.filter((o) => !below.has(o.id)).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                            </select></div>
                          <div><label className="label">Country</label><CountrySelect defaultValue={b.country} emptyLabel="— Any" /></div>
                          <div><label className="label">Industry / sector</label><input name="industry_sector" defaultValue={b.industry_sector ?? ""} list="sector-suggestions" maxLength={60} className="input" /></div>
                          <div className="md:col-span-2"><Submit className="btn-secondary">Save unit</Submit></div>
                        </ActionForm>
                      </details>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {b.country && <span title={b.country}><Pill tone="indigo">{countryCode(b.country) ?? ""} · {b.country}</Pill></span>}
                        {!b.country && b.effective_country && <span title="Inherited from parent unit"><Pill>{b.effective_country} (inherited)</Pill></span>}
                        {b.industry_sector && <Pill tone="emerald">{b.industry_sector}</Pill>}
                        {!b.effective_country && !b.industry_sector && <span className="text-xs text-slate-400">—</span>}
                      </div>
                    </td>
                    <td className="text-right text-xs">{usersBy.get(b.id) ?? 0}{usersTotal !== (usersBy.get(b.id) ?? 0) && <div className="text-slate-400">{usersTotal} incl. sub-units</div>}</td>
                    <td className="text-right text-xs">{accBy.get(b.id) ?? 0}{accTotal !== (accBy.get(b.id) ?? 0) && <div className="text-slate-400">{accTotal} incl. sub-units</div>}</td>
                    <td className="text-right"><form action={deleteLookupAction.bind(null, "business_units", b.id)}><ConfirmSubmit className="btn-ghost text-rose-600">Delete</ConfirmSubmit></form></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <RolesSection rows={roles} />
      </div>
      <p className="muted">Deleting a role or unit clears it from users and accounts; it does not delete them. A deleted unit&apos;s sub-units move up to its parent. Reporting lines are set per user under Users &amp; Access and support unlimited depth.</p>
    </div>
  );
}
