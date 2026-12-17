"use client";
import { useState } from "react";
import { ActionForm, Submit } from "./forms";
import { acknowledgeAlertAction, reopenAlertAction, resolveAlertAction, suppressAlertAction } from "@/app/actions/alerts";
import { RESOLUTION_TYPES, SUPPRESS_REASONS, type AlertStatus } from "@/lib/alert-shared";

/**
 * The buttons for one alert. Resolve and Suppress open a small form that needs a reason and notes.
 * Give it key={`${id}-${status}`} so it starts closed again after the status changes.
 */
export function AlertActions({ id, status, compact = false }: { id: number; status: AlertStatus; compact?: boolean }) {
  const [mode, setMode] = useState<"resolve" | "suppress" | null>(null);
  const btn = "rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-50";
  return (
    <div className={compact ? "space-y-1" : "space-y-2"}>
      <div className="flex flex-wrap gap-1">
        {status === "open" && <ActionForm action={acknowledgeAlertAction.bind(null, id)}><Submit className={btn} pendingText="…">Acknowledge</Submit></ActionForm>}
        {status !== "resolved" && <button type="button" className={btn} onClick={() => setMode(mode === "resolve" ? null : "resolve")}>Resolve…</button>}
        {(status === "open" || status === "acknowledged") && <button type="button" className={btn} onClick={() => setMode(mode === "suppress" ? null : "suppress")}>Suppress…</button>}
        {(status === "resolved" || status === "suppressed") && <ActionForm action={reopenAlertAction.bind(null, id)}><Submit className={btn} pendingText="…">Reopen</Submit></ActionForm>}
      </div>
      {mode === "resolve" && (
        <ActionForm action={resolveAlertAction.bind(null, id)} className="w-64 space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-2">
          <label className="label" htmlFor={`rt-${id}`}>Resolution</label>
          <select id={`rt-${id}`} name="resolution_type" required className="input text-xs" defaultValue="">
            <option value="" disabled>Choose…</option>
            {RESOLUTION_TYPES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <label className="label" htmlFor={`rn-${id}`}>Notes</label>
          <textarea id={`rn-${id}`} name="notes" required rows={2} maxLength={2000} className="input text-xs" placeholder="What was done, or why it is closed" />
          <Submit className="btn-primary text-xs" pendingText="Saving…">Resolve alert</Submit>
        </ActionForm>
      )}
      {mode === "suppress" && (
        <ActionForm action={suppressAlertAction.bind(null, id)} className="w-64 space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-2">
          <label className="label" htmlFor={`sr-${id}`}>Reason</label>
          <select id={`sr-${id}`} name="reason" required className="input text-xs" defaultValue="">
            <option value="" disabled>Choose…</option>
            {SUPPRESS_REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <label className="label" htmlFor={`sn-${id}`}>Notes</label>
          <textarea id={`sn-${id}`} name="notes" required rows={2} maxLength={2000} className="input text-xs" />
          <label className="label" htmlFor={`su-${id}`}>Suppress until (optional)</label>
          <input id={`su-${id}`} type="date" name="until" className="input text-xs" />
          <p className="text-[11px] text-slate-500">Empty: suppressed until the rule stops firing.</p>
          <Submit className="btn-primary text-xs" pendingText="Saving…">Suppress alert</Submit>
        </ActionForm>
      )}
    </div>
  );
}
