"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/types";
import { PASSWORD_POLICY_MESSAGE, PASSWORD_RULES, isStrongPassword } from "@/lib/password-policy";

/**
 * Password field for create / set / change flows. Lists the policy underneath with live ticks and
 * blocks form submission (native validity) until every rule passes. With `optional`, an empty
 * value is allowed (server generates a compliant temporary password).
 */
export function PasswordInput({
  name, label, optional = false, type = "password", id, autoComplete = "new-password",
}: { name: string; label: string; optional?: boolean; type?: "password" | "text"; id?: string; autoComplete?: string }) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const inputId = id ?? `pw-${name}`;
  useEffect(() => {
    const ok = (optional && value === "") || isStrongPassword(value);
    ref.current?.setCustomValidity(ok ? "" : PASSWORD_POLICY_MESSAGE);
  }, [value, optional]);
  useEffect(() => {
    // follow ActionForm's reset() after a successful submit
    const form = ref.current?.form;
    if (!form) return;
    const onReset = () => setValue("");
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);
  return (
    <div>
      <label className="label" htmlFor={inputId}>{label}</label>
      <input
        ref={ref} id={inputId} name={name} type={type} className="input" autoComplete={autoComplete}
        required={!optional} value={value} onChange={(e) => setValue(e.target.value)}
        aria-describedby={`${inputId}-rules`}
      />
      <ul id={`${inputId}-rules`} className="mt-1.5 space-y-0.5 text-xs">
        {PASSWORD_RULES.map((r) => {
          const met = r.test(value);
          return (
            <li key={r.id} className={met ? "text-emerald-700" : "text-slate-500"}>
              <span aria-hidden="true">{met ? "✓" : "•"}</span> {r.label}
            </li>
          );
        })}
      </ul>
      {optional && <p className="mt-1 text-xs text-slate-400">Leave blank to generate a compliant temporary password.</p>}
    </div>
  );
}

type Act = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

export function ActionForm({
  action, children, className, resetOnSuccess = false, id,
}: { action: Act; children: React.ReactNode; className?: string; resetOnSuccess?: boolean; id?: string }) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} id={id} action={formAction} className={className}>
      {children}
      {state?.error && <p className="mt-2 text-sm text-rose-600">{state.error}</p>}
      {state?.ok && <p className="mt-2 text-sm text-emerald-700 whitespace-pre-wrap">{state.ok}</p>}
    </form>
  );
}

export function Submit({ children, className = "btn-primary", pendingText }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingText ?? "Working…" : children}
    </button>
  );
}

/** Two-step confirm without browser dialogs. First click arms, second click submits. */
export function ConfirmSubmit({ children, className = "btn-danger", confirmText = "Click again to confirm" }: { children: React.ReactNode; className?: string; confirmText?: string }) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={armed ? className + " ring-2 ring-offset-1 ring-rose-400" : className}
      onClick={(e) => {
        if (!armed) {
          e.preventDefault();
          setArmed(true);
          setTimeout(() => setArmed(false), 4000);
        }
      }}
    >
      {pending ? "Working…" : armed ? confirmText : children}
    </button>
  );
}
