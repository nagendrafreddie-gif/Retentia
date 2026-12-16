"use client";
import { useActionState, useEffect } from "react";
import { setNewPasswordAction, type StepResult } from "@/app/actions/auth";

export function SetPasswordForm({ hint }: { hint: string }) {
  const [state, formAction, pending] = useActionState<StepResult, FormData>(setNewPasswordAction, null);
  const redirectTo = state?.redirectTo;
  useEffect(() => {
    if (redirectTo) window.location.replace(redirectTo);
  }, [redirectTo]);
  const busy = pending || !!redirectTo;
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="next">New password</label>
        <input id="next" name="next" type="password" required className="input" autoComplete="new-password" />
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      </div>
      <div>
        <label className="label" htmlFor="confirm">Confirm new password</label>
        <input id="confirm" name="confirm" type="password" required className="input" autoComplete="new-password" />
      </div>
      {state?.error && !pending && (
        <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {pending ? "Saving…" : redirectTo ? "Redirecting…" : "Set password and continue"}
      </button>
    </form>
  );
}
