import { redirect } from "next/navigation";
import { getPendingSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { newTotpSecret, otpauthUri } from "@/lib/totp";
import { BrandLogo } from "@/components/BrandLogo";
import { MfaForm } from "./mfa-form";

export const dynamic = "force-dynamic";

/**
 * Super Admin second sign-in step. First time: shows a new authenticator key to add to an app, and the
 * first code confirms it. After that: only asks for the current code (the key is never shown again).
 */
export default async function MfaPage() {
  const pending = await getPendingSession("mfa");
  if (!pending) redirect("/login");
  const u = db().prepare("SELECT email, mfa_secret, mfa_enabled FROM users WHERE id = ?").get(pending.user.id) as
    { email: string; mfa_secret: string | null; mfa_enabled: number };
  let secret = u.mfa_secret;
  const enrolling = !u.mfa_enabled;
  if (enrolling && !secret) {
    secret = newTotpSecret();
    db().prepare("UPDATE users SET mfa_secret = ?, mfa_last_step = NULL WHERE id = ? AND mfa_enabled = 0").run(secret, pending.user.id);
  }
  const brand = (db().prepare("SELECT brand_name FROM platform_settings WHERE id = 1").get() as { brand_name: string }).brand_name;
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-900 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <BrandLogo size={48} radius={10} title="" className="mx-auto mb-3 block shadow-md" />
          <h1 className="text-xl font-semibold">{enrolling ? "Set up your authenticator app" : "Enter your sign-in code"}</h1>
          <p className="muted mt-1">
            {enrolling
              ? "The Super Admin account needs a second step at every sign-in. This is shown only once."
              : "Open your authenticator app and enter the 6-digit code for this account."}
          </p>
        </div>
        {enrolling && secret && (
          <div className="mb-5 space-y-3 text-sm">
            <ol className="list-decimal space-y-1 pl-5 text-slate-700">
              <li>Open Google Authenticator, Microsoft Authenticator, 1Password or a similar app.</li>
              <li>Choose <strong>Add account</strong>, then <strong>Enter a setup key</strong> (time-based).</li>
              <li>Account: <strong>{u.email}</strong>. Key:</li>
            </ol>
            <div className="select-all rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-center font-mono text-base tracking-wider"
              data-mfa-secret={secret}>
              {secret.match(/.{1,4}/g)!.join(" ")}
            </div>
            <p className="text-xs text-slate-500">
              On a phone with the app installed you can also open this link: <a className="break-all text-indigo-700 underline" href={otpauthUri(secret, u.email, brand)}>add to authenticator</a>.
              Then type the code the app shows to finish.
            </p>
          </div>
        )}
        <MfaForm />
      </div>
    </div>
  );
}
