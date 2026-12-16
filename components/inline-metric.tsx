"use client";
import { useState } from "react";
import { ActionForm, Submit } from "./forms";
import { MetricInput, type MetricLite } from "./metric-input";
import { updateMetricInlineAction } from "@/app/actions/accounts";
import { daysUntil } from "@/lib/renewal";

/**
 * `renewalDate` is passed only for the Days to Renewal metric: the editor then offers the
 * value calculated from the account's Renewal Date (still editable).
 */
export function InlineMetric({ accountId, m, display, raw, renewalDate }: { accountId: number; m: MetricLite; display: string; raw: string; renewalDate?: string | null }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(raw);
  const suggested = renewalDate !== undefined ? daysUntil(renewalDate) : null;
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
      {suggested != null && (
        <p className="text-xs text-slate-500">
          {val === String(suggested) ? <span className="text-indigo-600">Auto-calculated from Renewal Date ({suggested} days).</span>
            : <>Renewal Date suggests {suggested} days. <button type="button" className="link" onClick={() => setVal(String(suggested))}>Use {suggested}</button></>}
        </p>
      )}
    </ActionForm>
  );
}
