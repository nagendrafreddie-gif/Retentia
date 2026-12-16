import Link from "next/link";
import { requireSuper } from "@/lib/auth";
import { db } from "@/lib/db";
import { NavLink } from "@/components/nav-link";
import { BrandLogo } from "@/components/BrandLogo";
import { logoutAction } from "@/app/actions/auth";

export const dynamic = "force-dynamic";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireSuper();
  const s = db().prepare("SELECT brand_name, brand_domain FROM platform_settings WHERE id = 1").get() as { brand_name: string; brand_domain: string };
  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 border-r border-slate-200 bg-white p-4">
        <Link href="/platform" className="mb-1 flex items-center gap-2">
          <BrandLogo size={32} radius={6} title="" />
          <span className="font-semibold">{s.brand_name}</span>
        </Link>
        <p className="mb-5 pl-10 text-xs text-slate-400">Platform Console · {s.brand_domain}</p>
        <nav className="space-y-1">
          <NavLink href="/platform" exact>Companies</NavLink>
          <NavLink href="/platform/audit">Platform Audit Log</NavLink>
          <NavLink href="/platform/settings">Platform Settings</NavLink>
        </nav>
        <div className="mt-8 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <div className="font-medium text-slate-700">{ctx.user.name}</div>
          <div className="truncate">{ctx.user.email}</div>
          <form action={logoutAction} className="mt-2"><button className="link text-xs">Sign out</button></form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8">{children}</main>
    </div>
  );
}
