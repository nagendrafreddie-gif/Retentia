import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCtx } from "@/lib/auth";
import { db } from "@/lib/db";
import { BrandLogo } from "@/components/BrandLogo";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string | string[] }> }) {
  // Already signed in -> skip the form. Not while re-rendering for the sign-in Server Action itself:
  // a redirect thrown from that re-render races the form's own navigation (the old "Signing in…" hang).
  const isActionRender = (await headers()).has("next-action");
  const ctx = isActionRender ? null : await getCtx();
  if (ctx) redirect(ctx.isSuper && !ctx.impersonating ? "/platform" : "/w");
  const { reason } = await searchParams;
  const expired = reason === "session_expired";
  const s = db().prepare("SELECT brand_name FROM platform_settings WHERE id = 1").get() as { brand_name: string };
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-900 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <BrandLogo size={56} radius={12} title="" className="mx-auto mb-3 block shadow-md" />
          <h1 className="text-xl font-semibold">{s.brand_name}</h1>
          <p className="muted">Customer health &amp; early warning</p>
        </div>
        {expired && (
          <div role="status" className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Your session has expired after 10 minutes of inactivity. Please sign in again.
          </div>
        )}
        <LoginForm />
      </div>
    </div>
  );
}
