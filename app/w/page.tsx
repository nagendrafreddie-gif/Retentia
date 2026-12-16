import Link from "next/link";
import { requireTenant } from "@/lib/auth";
import { scopedAccounts } from "@/lib/queries";
import { buTree } from "@/lib/bu";
import { PageHeader, StatusBadge, Empty, fmtDate } from "@/components/ui";
import { addDays, todayIn } from "@/lib/dates";

export default async function Overview() {
  const ctx = await requireTenant();
  const rows = scopedAccounts(ctx);
  const c = { green: 0, yellow: 0, red: 0, none: 0 };
  rows.forEach((r) => (r.status ? c[r.status]++ : c.none++));
  const scored = rows.filter((r) => r.score != null);
  const avg = scored.length ? Math.round(scored.reduce((s, r) => s + (r.score ?? 0), 0) / scored.length) : null;
  const today = todayIn(); // calendar date in India, not UTC
  const win = ctx.tenant.renewal_window_days;
  const horizon = addDays(today, win);
  const renewals = rows.filter((r) => r.renewal_date && r.renewal_date >= today && r.renewal_date <= horizon);
  const atRiskRenewals = renewals.filter((r) => r.status === "red" || r.status === "yellow");
  const risks = rows.filter((r) => r.status === "red" || r.status === "yellow").slice(0, 10);

  // Business units: each unit's row rolls up the accounts of all of its child sub-units.
  const tree = buTree(ctx.tenant.id);
  const direct = new Map<number | null, { g: number; y: number; r: number; n: number }>();
  rows.forEach((r) => {
    const e = direct.get(r.bu_id) ?? { g: 0, y: 0, r: 0, n: 0 };
    e.n++; if (r.status === "green") e.g++; if (r.status === "yellow") e.y++; if (r.status === "red") e.r++;
    direct.set(r.bu_id, e);
  });
  const rolled = tree.map((b) => {
    const t = { g: 0, y: 0, r: 0, n: 0 };
    for (const d of tree) if (d.id === b.id || d.path.includes(b.id)) {
      const e = direct.get(d.id); if (e) { t.g += e.g; t.y += e.y; t.r += e.r; t.n += e.n; }
    }
    return { b, t };
  }).filter((x) => x.t.n > 0);
  const unassigned = direct.get(null);

  const Tile = ({ label, value, tone, sub, href, hint }: { label: string; value: string | number; tone?: string; sub?: string; href: string; hint: string }) => (
    <Link
      href={href} title={hint} aria-label={`${label}: ${value}. ${hint}`}
      className="card group block cursor-pointer transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-indigo-500"
    >
      <div className="label flex items-center justify-between">{label}<span className="text-slate-300 transition group-hover:text-indigo-500" aria-hidden="true">→</span></div>
      <div className={`text-2xl font-semibold ${tone ?? "text-slate-900"}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </Link>
  );
  const pct = (n: number) => (rows.length ? `${Math.round((n / rows.length) * 100)}%` : undefined);

  return (
    <div className="max-w-6xl">
      <PageHeader title="Overview" subtitle={ctx.isAdmin ? "All accounts in the company." : "Your book, your team's books and any accounts or units shared with you."} />
      {rows.length === 0 ? (
        <Empty>
          No accounts in your view yet.{" "}
          {ctx.isAdmin ? <>Start by <Link className="link" href="/w/admin/import">importing a spreadsheet</Link> or <Link className="link" href="/w/accounts">adding accounts manually</Link>.</> : "Ask your Company Admin to assign accounts to you."}
        </Empty>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-5">
            <Tile label="Accounts in view" value={rows.length} sub={avg != null ? `Avg score ${avg}` : undefined} href="/w/accounts" hint="Open all accounts in your view" />
            <Tile label="Green" value={c.green} tone="text-emerald-600" sub={pct(c.green)} href="/w/accounts?status=green" hint="Open Green accounts" />
            <Tile label="Amber" value={c.yellow} tone="text-amber-600" sub={pct(c.yellow)} href="/w/accounts?status=amber" hint="Open Amber accounts" />
            <Tile label="Red" value={c.red} tone="text-rose-600" sub={pct(c.red)} href="/w/accounts?status=red" hint="Open Red accounts" />
            <Tile label={`Renewals ≤ ${win}d`} value={renewals.length} sub={`${atRiskRenewals.length} at risk`} tone={atRiskRenewals.length ? "text-rose-600" : undefined} href={`/w/accounts?renewal=${win}d`} hint={`Open accounts renewing in the next ${win} days`} />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-0 lg:col-span-2">
              <div className="flex items-center justify-between px-5 pt-4"><h2 className="h2">Top risks</h2><Link className="link text-sm" href="/w/digest">Full action report →</Link></div>
              {risks.length === 0 ? <p className="muted p-5">No Red or Amber accounts. 🎉</p> : (
                <table className="table mt-2">
                  <thead><tr><th>Account</th><th>Health</th><th>Owner</th><th>Renewal</th><th>Top driver</th></tr></thead>
                  <tbody>
                    {risks.map((r) => {
                      const ex = r.explain_json ? JSON.parse(r.explain_json) : null;
                      const top = ex?.fired?.slice().sort((a: { points: number }, b: { points: number }) => a.points - b.points)[0];
                      return (
                        <tr key={r.id}>
                          <td><Link className="link font-medium" href={`/w/accounts/${r.id}`}>{r.name}</Link></td>
                          <td><StatusBadge status={r.status} score={r.score} /></td>
                          <td className="text-xs">{r.owner_name ?? "—"}</td>
                          <td className="text-xs">{fmtDate(r.renewal_date)}</td>
                          <td className="text-xs text-slate-600">{top ? `${top.name} (${top.points})` : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            <div className="card p-0">
              <h2 className="h2 px-5 pt-4">By internal business unit</h2>
              <p className="px-5 text-xs text-slate-500">Your own teams / regions. Parent units include their sub-units.</p>
              <table className="table mt-2">
                <thead><tr><th>Unit</th><th className="text-right">G</th><th className="text-right">A</th><th className="text-right">R</th></tr></thead>
                <tbody>
                  {rolled.map(({ b, t }) => (
                    <tr key={b.id}>
                      <td style={{ paddingLeft: 12 + b.depth * 14 }}>
                        {b.depth > 0 && <span className="mr-1 text-slate-300">└</span>}
                        <Link className="link" href={`/w/accounts?bu=${b.id}`}>{b.name}</Link> <span className="text-xs text-slate-400">({t.n})</span>
                      </td>
                      <td className="text-right text-emerald-600">{t.g}</td><td className="text-right text-amber-600">{t.y}</td><td className="text-right font-semibold text-rose-600">{t.r}</td>
                    </tr>
                  ))}
                  {unassigned && (
                    <tr><td><Link className="link" href="/w/accounts?bu=none">Unassigned</Link> <span className="text-xs text-slate-400">({unassigned.n})</span></td>
                      <td className="text-right text-emerald-600">{unassigned.g}</td><td className="text-right text-amber-600">{unassigned.y}</td><td className="text-right font-semibold text-rose-600">{unassigned.r}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
