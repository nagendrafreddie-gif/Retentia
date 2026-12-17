"use client";
import { useState } from "react";
import { ActionForm, Submit } from "./forms";
import { MetricInput, type MetricLite } from "./metric-input";
import { updateMetricInlineAction } from "@/app/actions/accounts";
import { daysUntil, renewalCountdownText } from "@/lib/renewal";

/**
 * `renewalDate` is passed only for the Days to Renewal metric. While the account has a Renewal
 * Date the value is the countdown: shown with where it comes from, and not editable here (the
 * server refuses it too). Without one, the number can be typed as before.
 */
export function InlineMetric({ accountId, m, display, raw, renewalDate }: { accountId: number; m: MetricLite; display: string; raw: string; renewalDate?: string | null }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(raw);
  const countdown = renewalDate !== undefined ? daysUntil(renewalDate) : null;
  if (countdown != null)
    return (
      <span className="inline-flex flex-wrap items-center gap-2" title="Counted from the account's Renewal Date. Change the Renewal Date (Edit account) to change it.">
        <span className={countdown < 0 ? "font-medium text-red-700" : ""}>{countdown}</span>
        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs text-indigo-700">⟳ auto · {renewalCountdownText(countdown)}</span>
      </span>
    );
  if (!m.editable) return <span>{display}</span>;
  if (!editing)
    return (
      <button type="button" onClick={() => { setVal(raw); setEditing(true); }} className="group inline-flex items-center gap-2 rounded px-1 text-left hover:bg-indigo-50">
        <span>{display}</span><span className="text-xs text-indigo-500 opacity-60 group-hover:opacity-100">✎ update</span>
      </button>
    );
  return (
    <ActionForm action={updateMetricInlineAction.bind(null, accountId, m.id)} className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-44"><MetricInput key={val} m={m} name="value" defaultValue={val} /></div>
        <input name="note" placeholder="Optional note (kept in audit log)" className="input w-64" />
        <Submit>Save</Submit>
        <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
      </div>
      {renewalDate === null && (
        <p className="text-xs text-slate-500">This account has no Renewal Date, so the number stays as typed. Set a Renewal Date (Edit account) and it counts down by itself.</p>
      )}
    </ActionForm>
  );
}
