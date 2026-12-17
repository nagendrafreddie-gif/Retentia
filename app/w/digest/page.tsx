import Link from "next/link";
import { requireTenant } from "@/lib/auth";
import { buildDigest } from "@/lib/digest";
import { PageHeader, StatusBadge, Empty, fmtDate } from "@/components/ui";
import { AlertsTable } from "@/components/alerts-table";

export default async function DigestPage() {
  const ctx = await requireTenant();
  const d = buildDigest(ctx);
  const label = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" }[d.schedule];
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title="Digest & Action Report"
        subtitle={`${label} report · changes since ${fmtDate(d.since.toISOString())} · ${d.accounts} account(s) in your visibility${ctx.isAdmin ? " (whole company)" : ""}`}
        actions={<><a className="btn-secondary" href="/api/digest/export?format=xlsx">Export .xlsx</a><a className="btn-secondary" href="/api/digest/export?format=csv">Export .csv</a></>}
      />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="card"><div className="label">Red / Amber &amp; drops</div><div className="text-2xl font-semibold text-rose-600">{d.risks.length}</div><div className="text-xs text-slate-500">{d.risks.filter((r) => r.worsened).length} worsened this period</div></div>
        <div className="card"><div className="label">Open alerts</div><div className="text-2xl font-semibold text-rose-600">{d.alerts.length}</div><div className="text-xs text-slate-500">{d.alerts.filter((a) => a.severity === "red").length} Red · {d.alerts.filter((a) => a.status === "open").length} not yet acknowledged</div></div>
        <div className="card"><div className="label">Renewals ≤ {ctx.tenant.renewal_window_days} days</div><div className="text-2xl font-semibold">{d.renewals.length}</div><div className="text-xs text-slate-500">{d.renewals.filter((r) => r.account.status !== "green").length} not Green</div></div>
        <div className="card"><div className="label">Stale manual fields (&gt; {ctx.tenant.stale_days}d)</div><div className="text-2xl font-semibold text-amber-600">{d.stale.length}</div><div className="text-xs text-slate-500">across {new Set(d.stale.map((s) => s.account.id)).size} account(s)</div></div>
      </div>

      <section className="card p-0">
        <h2 className="h2 px-5 pt-4">1 · Red / Amber accounts and score drops</h2>
        {d.risks.length === 0 ? <div className="p-5"><Empty>Nothing at risk in your view.</Empty></div> : (
          <table className="table mt-2">
            <thead><tr><th>Account</th><th>Now</th><th>Period start</th><th>Change</th><th>Owner</th><th>Renewal</th><th>Top drivers</th><th>Recommended actions</th></tr></thead>
            <tbody>
              {d.risks.map((r) => (
                <tr key={r.account.id} className={r.worsened ? "bg-rose-50/50" : ""}>
                  <td><Link className="link font-medium" href={`/w/accounts/${r.account.id}`}>{r.account.name}</Link>{r.worsened && <div className="text-xs font-semibold text-rose-600">▼ status worsened</div>}</td>
                  <td><StatusBadge status={r.account.status} score={r.account.score} /></td>
                  <td>{r.prevStatus ? <StatusBadge status={r.prevStatus} score={r.prevScore} /> : <span className="text-xs text-slate-400">new / no baseline</span>}</td>
                  <td className={`font-mono text-sm ${r.delta != null && r.delta < 0 ? "text-rose-600" : ""}`}>{r.delta == null ? "—" : `${r.delta > 0 ? "+" : ""}${r.delta}`}</td>
                  <td className="text-xs">{r.account.owner_name ?? "—"}</td>
                  <td className="text-xs">{fmtDate(r.account.renewal_date)}</td>
                  <td className="max-w-sm text-xs text-slate-600">{r.drivers || "—"}</td>
                  <td className="max-w-sm text-xs text-indigo-700">{r.actions.length ? <ul className="list-disc space-y-0.5 pl-4">{r.actions.map((x, i) => <li key={i}>{x}</li>)}</ul> : <span className="text-slate-400">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card p-0">
        <h2 className="h2 px-5 pt-4">2 · Open alerts</h2>
        <p className="muted px-5">Open and acknowledged alerts on the accounts in your view, worst first.</p>
        {d.alerts.length === 0 ? <div className="p-5"><Empty>No open alerts.</Empty></div> : <AlertsTable rows={d.alerts.slice(0, 300)} />}
        {d.alerts.length > 300 && <p className="muted px-5 pb-4">Showing 300 of {d.alerts.length}. Export for the full list.</p>}
      </section>

      <section className="card p-0">
        <h2 className="h2 px-5 pt-4">3 · Upcoming renewals</h2>
        {d.renewals.length === 0 ? <div className="p-5"><Empty>No renewals in the next {ctx.tenant.renewal_window_days} days.</Empty></div> : (
          <table className="table mt-2">
            <thead><tr><th>Account</th><th>Renewal</th><th>Days</th><th>Health</th><th>Owner</th></tr></thead>
            <tbody>
              {d.renewals.map((r) => (
                <tr key={r.account.id}>
                  <td><Link className="link font-medium" href={`/w/accounts/${r.account.id}`}>{r.account.name}</Link></td>
                  <td className="text-xs">{fmtDate(r.account.renewal_date)}</td>
                  <td className={`font-mono text-sm ${r.days <= 30 ? "font-semibold text-rose-600" : ""}`}>{r.days}</td>
                  <td><StatusBadge status={r.account.status} score={r.account.score} /></td>
                  <td className="text-xs">{r.account.owner_name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card p-0">
        <h2 className="h2 px-5 pt-4">4 · Stale manual fields</h2>
        <p className="muted px-5">CSM &amp; Manager updatable fields never set or not refreshed in {ctx.tenant.stale_days} days.</p>
        {d.stale.length === 0 ? <div className="p-5"><Empty>All manual fields are fresh.</Empty></div> : (
          <table className="table mt-2">
            <thead><tr><th>Account</th><th>Field</th><th>Last updated</th><th>Owner</th></tr></thead>
            <tbody>
              {d.stale.slice(0, 300).map((s, i) => (
                <tr key={i}>
                  <td><Link className="link" href={`/w/accounts/${s.account.id}`}>{s.account.name}</Link></td>
                  <td>{s.metric}</td>
                  <td className="text-xs">{s.lastUpdated ? fmtDate(s.lastUpdated) : <span className="text-amber-700">Never</span>}</td>
                  <td className="text-xs">{s.account.owner_name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {d.stale.length > 300 && <p className="muted px-5 pb-4">Showing 300 of {d.stale.length}. Export for the full list.</p>}
      </section>
    </div>
  );
}
