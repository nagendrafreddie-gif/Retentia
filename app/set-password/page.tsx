import { redirect } from "next/navigation";
import { getPendingSession } from "@/lib/auth";
import { PASSWORD_POLICY_MESSAGE } from "@/lib/password-policy";
import { BrandLogo } from "@/components/BrandLogo";
import { SetPasswordForm } from "./set-password-form";

export const dynamic = "force-dynamic";

/** First sign-in, or after an admin reset: the user must choose their own password before anything else. */
export default async function SetPasswordPage() {
  const pending = await getPendingSession("password");
  if (!pending) redirect("/login");
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-900 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <BrandLogo size={48} radius={10} title="" className="mx-auto mb-3 block shadow-md" />
          <h1 className="text-xl font-semibold">Choose your password</h1>
          <p className="muted mt-1">
            Signed in as <strong>{pending.user.email}</strong>. The password you were given only works once:
            choose your own to continue.
          </p>
        </div>
        <SetPasswordForm hint={PASSWORD_POLICY_MESSAGE} />
      </div>
    </div>
  );
}
