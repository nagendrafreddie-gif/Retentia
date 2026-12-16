"use client";
import { useActionState, useEffect, useState } from "react";
import { loginAction, type LoginResult } from "@/app/actions/auth";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginResult, FormData>(loginAction, null);
  const [email, setEmail] = useState("");
  const redirectTo = state?.redirectTo;

  useEffect(() => {
    // Hard navigation: the session cookie set by the action is sent on this very request.
    if (redirectTo) window.location.replace(redirectTo);
  }, [redirectTo]);

  const busy = pending || !!redirectTo;
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">Email</label>
        {/* controlled so React's post-action form reset doesn't wipe it after a failed attempt */}
        <input id="email" name="email" type="email" required className="input" autoComplete="username"
          value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required className="input" autoComplete="current-password" />
      </div>
      {state?.error && !pending && (
        <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {pending ? "Signing in…" : redirectTo ? "Redirecting…" : "Sign in"}
      </button>
    </form>
  );
}
