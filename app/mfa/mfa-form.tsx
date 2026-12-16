"use client";
import { useActionState, useEffect } from "react";
import { verifyMfaAction, type StepResult } from "@/app/actions/auth";

export function MfaForm() {
  const [state, formAction, pending] = useActionState<StepResult, FormData>(verifyMfaAction, null);
  const redirectTo = state?.redirectTo;
  useEffect(() => {
    if (redirectTo) window.location.replace(redirectTo);
  }, [redirectTo]);
  const busy = pending || !!redirectTo;
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="code">6-digit code</label>
        <input id="code" name="code" inputMode="numeric" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus
          className="input text-center font-mono text-lg tracking-widest" autoComplete="one-time-code" />
      </div>
      {state?.error && !pending && (
        <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {pending ? "Checking…" : redirectTo ? "Redirecting…" : "Verify and continue"}
      </button>
    </form>
  );
}
