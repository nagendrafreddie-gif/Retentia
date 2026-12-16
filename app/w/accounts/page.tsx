import Link from "next/link";
import { FilterBar } from "@/components/filter-bar";
import { BulkReassignBar, SelectAllAccounts } from "@/components/bulk-reassign";
import { requireTenant } from "@/lib/auth";
import { lookups, metricLites, parentFamilies, parentOptions, renewalDays, scopedAccounts, valuesByAccount, type AccountFilters, type AccountRow } from "@/lib/queries";
import { statusFromParam, statusLabel } from "@/lib/status";
import { tenantMetrics } from "@/lib/accounts";
import { assignableOwners, canManageAccounts } from "@/lib/scope";
import { formatMetricValue } from "@/lib/metric-utils";
import { arrMetric, familyStats, money } from "@/lib/hierarchy";
import { PageHeader, StatusBadge, Empty, Pill, fmtDate } from "@/components/ui";
import { AccountModal } from "@/components/account-modal";
import { ActionForm, Submit } from "@/components/forms";
import { recalcAllAction } from "@/app/actions/accounts";

const HIER_LABEL: Record<string, string> = { parent: "Parent accounts", child: "Child accounts", standalone: "Standalone accounts" };

export default async function AccountsPage({ searchParams }: { searchParams: Promise<AccountFilters> }) {
  const ctx = await requireTenant();
  const f = await searchParams;
  const rows = scopedAccounts(ctx, f);
  const metrics = tenantMetrics(ctx.tenant.id);
  const vals = valuesByAccount(ctx.tenant.id, rows.map((r) => r.id));
  const { users, bus, roles } = lookups(ctx.tenant.id);
  const families = parentFamilies(ctx);
  const manage = canManageAccounts(ctx);
  const rollup = f.rollup === "1";
  const qs = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== "rollup") as [string, string][]).toString();
  // URL params (e.g. from the Overview cards) pre-fill the filter bar
  const st = statusFromParam(f.status);
  const statusSel = st === "yellow" ? "amber" : st ?? "";
  const rd = renewalDays(f.renewal);
  const renewalOpts = [...new Set([30, 60, 90, ctx.tenant.renewal_window_days, ...(rd ? [rd] : [])])].sort((a, b) => a - b);
  const buIdx = bus.findIndex((b) => String(b.id) === f.bu);
  const buName = buIdx >= 0 ? bus[buIdx].name : null;
  // tree order: the next row is a child exactly when it sits deeper
  const hasSubUnits = buIdx >= 0 && (bus[buIdx + 1]?.depth ?? -1) > bus[buIdx].depth;
  const famName = families.find((x) => String(x.id) === f.family)?.name;

  // Tree view: keep the risk ordering, but list each visible Child right under its visible Parent.
  // Each physical account is still exactly one row (no double counting in the totals above).
  const byParent = new Map<number, AccountRow[]>();
  const ids = new Set(rows.map((r) => r.id));
  rows.forEach((r) => { if (r.parent_account_id != null && ids.has(r.parent_account_id)) byParent.set(r.parent_account_id, [...(byParent.get(r.parent_account_id) ?? []), r]); });
  const ordered: { r: AccountRow; nested: boolean }[] = [];
  rows.forEach((r) => {
    if (r.parent_account_id != null && ids.has(r.parent_account_id)) return; // emitted under its parent
    ordered.push({ r, nested: false });
    (byParent.get(r.id) ?? []).forEach((c) => ordered.push({ r: c, nested: true }));
  });

  // Family roll-up (Parent + its Children visible to this user)
  const arrM = arrMetric(ctx.tenant.id, metrics);
  const arrOf = (id: number) => (arrM ? vals.get(id)?.get(arrM.id)?.value_num ?? 0 : 0);
  const famRows = rollup ? new Map(rows.filter((r) => r.child_count > 0).map((p) => {
    const kids = scopedAccounts(ctx, { family: String(p.id) }).filter((k) => k.id !== p.id);
    const kv = arrM ? valuesByAccount(ctx.tenant.id, kids.map((k) => k.id)) : null;
    const famArr = (id: number) => (id === p.id ? arrOf(id) : arrM ? kv!.get(id)?.get(arrM.id)?.value_num ?? 0 : 0);
    return [p.id, familyStats(ctx.tenant, p, kids, famArr)] as const;
  })) : null;
  const withRollup = (on: boolean) => `/w/accounts?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(qs)), ...(on ? { rollup: "1" } : {}) }).toString()}`;

  return (
    <div>
      <PageHeader
        title="Accounts"
        subtitle={`${rows.length} account(s) in your view${statusSel ? ` · ${statusSel === "unscored" ? "Not scored" : statusLabel(st)}` : ""}${rd ? ` · renewing in the next ${rd} days` : ""}${buName ? ` · ${buName}${hasSubUnits ? " incl. sub-units" : ""}` : ""}${f.hier && HIER_LABEL[f.hier] ? ` · ${HIER_LABEL[f.hier]}` : ""}${famName ? ` · ${famName} family` : ""}`}
        actions={
          <>
            <a className="btn-secondary" href={`/api/accounts/export?${qs}`}>Export .xlsx</a>
            {ctx.isAdmin && (
              <ActionForm action={recalcAllAction}><Submit className="btn-secondary" pendingText="Recalculating…">Recalculate All Scores</Submit></ActionForm>
            )}
            {manage && (
              <AccountModal buttonLabel="+ New account" owners={assignableOwners(ctx)} bus={bus} parents={parentOptions(ctx)} metrics={metricLites(ctx, metrics)} values={{}} canManage />
            )}
          </>
        }
      />
      <FilterBar active={!!qs} clearHref={rollup ? "/w/accounts?rollup=1" : "/w/accounts"}>
        <input name="q" defaultValue={f.q ?? ""} placeholder="Search account" className="input w-56" aria-label="Search account" />
        <select name="status" defaultValue={statusSel} className="input w-36" aria-label="Health status">
          <option value="">All statuses</option><option value="red">Red</option><option value="amber">Amber</option><option value="green">Green</option><option value="unscored">Not scored</option>
        </select>
        <select name="owner" defaultValue={f.owner ?? ""} className="input w-48" aria-label="Owner">
          <option value="">All owners</option><option value="none">Unassigned</option>
          {users.filter((u) => u.status === "active").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select name="hier" defaultValue={f.hier ?? ""} className="input w-44" aria-label="Account hierarchy type">
          <option value="">All hierarchy types</option><option value="parent">Parent accounts</option><option value="child">Child accounts</option><option value="standalone">Standalone</option>
        </select>
        {families.length > 0 && (
          <select name="family" defaultValue={f.family ?? ""} className="input w-52" aria-label="Parent family">
            <option value="">All parent families</option>
            {families.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.n + 1})</option>)}
          </select>
        )}
        <select name="bu" defaultValue={f.bu ?? ""} className="input w-48" aria-label="Internal business unit">
          <option value="">All internal units</option><option value="none">No unit</option>
          {bus.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        <select name="renewal" defaultValue={rd ? `${rd}d` : ""} className="input w-44" aria-label="Renewal window">
          <option value="">Any renewal date</option>
          {renewalOpts.map((d) => <option key={d} value={`${d}d`}>Renewing ≤ {d} days</option>)}
        </select>
        <select name="role" defaultValue={f.role ?? ""} className="input w-44" aria-label="Owner role">
          <option value="">Any owner role</option>
          {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        {rollup && <input type="hidden" name="rollup" value="1" />}
      </FilterBar>
      {families.length > 0 && (
        <div className="mb-3 flex items-center gap-2 text-sm">
          <Link href={withRollup(!rollup)} className={rollup ? "btn-primary" : "btn-secondary"} aria-pressed={rollup}>{rollup ? "✓ " : ""}Show Family Roll-Up</Link>
          <span className="text-xs text-slate-500">Adds combined family {arrM?.name ?? "value"} and health counts to each Parent row. Totals above still count every account once.</span>
        </div>
      )}
      {rows.length === 0 ? (
        <Empty>No accounts match.</Empty>
      ) : (
        <>
        {manage && <BulkReassignBar owners={assignableOwners(ctx).map((o) => ({ id: o.id, name: o.name }))} />}
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                {manage && <th className="w-8"><SelectAllAccounts /></th>}
                <th>Account</th><th>Health</th><th>Owner</th><th>Internal unit</th><th>Renewal</th>
                {rollup && <th className="whitespace-nowrap">Family roll-up</th>}
                {metrics.map((m) => <th key={m.id} className="whitespace-nowrap">{m.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {ordered.map(({ r, nested }) => {
                const fam = famRows?.get(r.id);
                return (
                  <tr key={r.id} className={`hover:bg-slate-50 ${nested ? "bg-slate-50/40" : ""}`}>
                    {manage && <td><input type="checkbox" name="ids" value={r.id} form="bulk-reassign" aria-label={`Select ${r.name}`} /></td>}
                    <td className="whitespace-nowrap" style={nested ? { paddingLeft: 32 } : undefined}>
                      {nested && <span className="mr-1 text-slate-300" aria-hidden="true">↳</span>}
                      <Link className="link font-medium" href={`/w/accounts/${r.id}`}>{r.name}</Link>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {r.child_count > 0 && <Pill tone="indigo">Parent · {r.child_count} {r.child_count === 1 ? "child" : "children"}</Pill>}
                        {r.parent_account_id != null && <Pill>↳ Child of {r.parent_name ?? `#${r.parent_account_id}`}</Pill>}
                        {r.child_segment_label && <Pill tone="emerald">{r.child_segment_label}</Pill>}
                        {r.parent_account_id != null && r.parent_owner_id != null && r.owner_id !== r.parent_owner_id && <Pill tone="amber">Exception CSM</Pill>}
                      </div>
                    </td>
                    <td><StatusBadge status={r.status} score={r.score} /></td>
                    <td className="whitespace-nowrap text-xs">{r.owner_name ?? "—"}</td>
                    <td className="text-xs">{r.bu_name ?? "—"}</td>
                    <td className="whitespace-nowrap text-xs">{fmtDate(r.renewal_date)}</td>
                    {rollup && (
                      <td className="whitespace-nowrap text-xs">
                        {fam ? (
                          <>
                            {arrM && <div className="font-semibold tabular-nums">{money(fam.arrTotal)} <span className="font-normal text-slate-400">family {arrM.name}</span></div>}
                            <div className="tabular-nums"><span className="text-emerald-600">{fam.counts.green} G</span> · <span className="text-amber-600">{fam.counts.yellow} A</span> · <span className="text-rose-600">{fam.counts.red} R</span>{fam.counts.none ? <span className="text-slate-400"> · {fam.counts.none} n/s</span> : null}</div>
                          </>
                        ) : <span className="text-slate-300">—</span>}
                      </td>
                    )}
                    {metrics.map((m) => <td key={m.id} className="whitespace-nowrap text-xs">{formatMetricValue(m, vals.get(r.id)?.get(m.id))}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}
