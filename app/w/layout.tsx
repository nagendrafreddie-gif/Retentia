import Link from "next/link";
import { requireTenant } from "@/lib/auth";
import { db } from "@/lib/db";
import { countryCode } from "@/lib/countries";
import { NavLink } from "@/components/nav-link";
import { BrandLogo } from "@/components/BrandLogo";
import { HeaderAvatar } from "@/components/avatar";
import { exitImpersonationAction, logoutAction } from "@/app/actions/auth";
import { activeAlertCounts } from "@/lib/alerts";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireTenant();
  const s = db().prepare("SELECT brand_name FROM platform_settings WHERE id = 1").get() as { brand_name: string };
  const role = ctx.user.role_id
    ? (db().prepare("SELECT name FROM roles WHERE id = ?").get(ctx.user.role_id) as { name: string } | undefined)?.name
    : null;
  const roleLine = ctx.impersonating ? "Platform Super Admin" : [role, ctx.user.is_company_admin ? "Company Admin" : null].filter(Boolean).join(" · ");
  const headline = ctx.impersonating ? "Platform Super Admin" : ctx.user.designation || roleLine || ctx.user.email;
  const cc = countryCode(ctx.user.country);
  const alerts = activeAlertCounts(ctx);
  return (
    <div className="min-h-screen">
      {ctx.impersonating && (
        <div className="no-print sticky top-0 z-50 flex items-center justify-between gap-4 bg-amber-400 px-6 py-2 text-sm font-medium text-amber-950 shadow">
          <span>🔍 Inspecting Tenant: <strong>{ctx.tenant.name}</strong>{ctx.tenant.status === "suspended" && " (suspended)"} · all actions are recorded in the Platform Audit Log</span>
          <form action={exitImpersonationAction}><button className="rounded-md bg-amber-950 px-3 py-1 text-xs font-semibold text-amber-50 hover:bg-amber-900">Exit to Platform Console</button></form>
        </div>
      )}
      <div className="flex">
        <aside className="no-print sticky top-0 h-screen w-60 shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-4">
          <Link href="/w" className="mb-1 flex items-center gap-2">
            <BrandLogo size={32} radius={6} title="" />
            <span className="font-semibold">{s.brand_name}</span>
          </Link>
          <p className="mb-5 truncate pl-10 text-xs text-slate-400">{ctx.tenant.name}</p>
          <nav className="space-y-1">
            <NavLink href="/w" exact>Overview</NavLink>
            <NavLink href="/w/dashboard">Dashboard</NavLink>
            <NavLink href="/w/accounts">Accounts</NavLink>
            <NavLink href="/w/alerts">
              <span className="flex items-center justify-between">Alerts
                {alerts.total > 0 && <span data-alert-badge={alerts.total} title={`${alerts.total} open or acknowledged alert(s): ${alerts.red} Red, ${alerts.yellow} Amber, ${alerts.info} Info`}
                  className={`rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${alerts.red ? "bg-rose-600 text-white" : "bg-amber-100 text-amber-800"}`}>{alerts.total}</span>}
              </span>
            </NavLink>
            <NavLink href="/w/digest">Digest &amp; Action Report</NavLink>
          </nav>
          {ctx.isAdmin && (
            <>
              <p className="mb-1 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Company Admin</p>
              <nav className="space-y-1">
                <NavLink href="/w/admin/import">Import Excel / CSV</NavLink>
                <NavLink href="/w/admin/users">Users &amp; Access</NavLink>
                <NavLink href="/w/admin/org">Roles &amp; Business Units</NavLink>
                <NavLink href="/w/admin/metrics">Metric Registry</NavLink>
                <NavLink href="/w/admin/rules">Health Rules</NavLink>
                <NavLink href="/w/admin/settings">Scoring &amp; Schedule</NavLink>
                <NavLink href="/w/admin/audit">Company Audit Log</NavLink>
              </nav>
            </>
          )}
          <div className="mt-8 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <div className="font-medium text-slate-700">{ctx.user.name}</div>
            <div className="truncate">{roleLine || ctx.user.email}</div>
            {!ctx.impersonating && <Link href="/w/profile" className="link mt-2 block">My profile</Link>}
            {!ctx.impersonating && <form action={logoutAction} className="mt-1"><button className="link text-xs">Sign out</button></form>}
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="no-print flex h-14 items-center justify-end gap-3 border-b border-slate-200 bg-white/90 px-8 backdrop-blur" aria-label="Signed-in user">
            <div className="min-w-0 text-right leading-tight">
              <div className="truncate text-sm font-semibold text-slate-800">{ctx.user.name}</div>
              <div className="flex items-center justify-end gap-1.5 text-xs text-slate-500">
                <span className="truncate">{headline}</span>
                {ctx.user.country && (
                  <span title={ctx.user.country} className="rounded bg-slate-100 px-1.5 py-px text-[10px] font-semibold tracking-wide text-slate-600 ring-1 ring-inset ring-slate-200">
                    {cc ?? ctx.user.country}
                  </span>
                )}
              </div>
            </div>
            <HeaderAvatar url={ctx.user.avatar_url} name={ctx.user.name} href={ctx.impersonating ? null : "/w/profile"} />
          </header>
          <main className="min-w-0 p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
