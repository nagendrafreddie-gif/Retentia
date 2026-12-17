"use client";
import { useState } from "react";
import { ActionForm, Submit } from "./forms";
import { MetricInput, type MetricLite } from "./metric-input";
import { saveAccountAction } from "@/app/actions/accounts";
import { daysUntil, isDaysToRenewal, renewalCountdownText } from "@/lib/renewal";
import { CHILD_DIMENSIONS, SEGMENT_SUGGESTIONS } from "@/lib/hierarchy-shared";
import { COUNTRIES } from "@/lib/countries";

interface Opt { id: number; name: string; label?: string }
export interface ParentOpt { id: number; name: string; owner_id: number | null; owner_name: string | null; dimension: string | null; segments: string[] }

export function AccountModal({
  account, owners, bus, parents = [], metrics, values, canManage, buttonLabel, buttonClass = "btn-primary",
}: {
  account?: {
    id: number; name: string; owner_id: number | null; bu_id: number | null; renewal_date: string | null;
    parent_account_id?: number | null; child_dimension_type?: string | null; child_segment_label?: string | null; child_count?: number;
  };
  owners: Opt[]; bus: Opt[]; parents?: ParentOpt[]; metrics: MetricLite[]; values: Record<number, string>; canManage: boolean;
  buttonLabel: string; buttonClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const daysMetric = metrics.find(isDaysToRenewal);
  const [renewal, setRenewal] = useState(account?.renewal_date ?? "");
  // typed Days to Renewal, used only while there is no Renewal Date (with one, the value is the countdown)
  const [days, setDays] = useState(daysMetric ? values[daysMetric.id] ?? "" : "");
  const countdown = daysUntil(renewal);

  // ---- customer hierarchy + CSM inheritance ----
  const kids = account?.child_count ?? 0;
  const [role, setRole] = useState<"top" | "child">(account?.parent_account_id ? "child" : "top");
  const [parentId, setParentId] = useState(account?.parent_account_id ? String(account.parent_account_id) : "");
  const [owner, setOwner] = useState(account?.owner_id != null ? String(account.owner_id) : "");
  const [inherited, setInherited] = useState(false);
  const [dimension, setDimension] = useState(account?.child_dimension_type ?? "");
  const parent = parents.find((p) => String(p.id) === parentId);
  // the parent's CSM may sit outside the actor's team: still offer it so the inherited default can be kept
  const ownerOpts = parent?.owner_id != null && !owners.some((o) => o.id === parent.owner_id)
    ? [...owners, { id: parent.owner_id, name: `${parent.owner_name ?? `#${parent.owner_id}`} (Parent CSM)` }] : owners;
  const isException = role === "child" && parent && parent.owner_id != null && owner !== "" && owner !== String(parent.owner_id);
  const ownerChanged = !!account && owner !== (account.owner_id != null ? String(account.owner_id) : "");
  const segOptions = parent
    ? [...new Set([...parent.segments, ...(parent.dimension === "Geography" ? COUNTRIES.map((c) => c.name) : SEGMENT_SUGGESTIONS[parent.dimension ?? ""] ?? [])])]
    : [];

  function pickParent(v: string) {
    setParentId(v);
    const p = parents.find((x) => String(x.id) === v);
    // default the Child's CSM to the Parent's CSM; the admin can still override below as an exception
    if (p && p.owner_id != null) { setOwner(String(p.owner_id)); setInherited(true); }
    else setInherited(false);
  }
  function pickRole(r: "top" | "child") {
    setRole(r);
    if (r === "child" && parentId) pickParent(parentId);
    else setInherited(false);
  }


  return (
    <>
      <button type="button" className={buttonClass} onClick={() => setOpen(true)}>{buttonLabel}</button>
      {open && (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-6" onClick={() => setOpen(false)}>
          <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="h2">{account ? `Edit ${account.name}` : "New account"}</h2>
              <button className="btn-ghost" onClick={() => setOpen(false)}>✕</button>
            </div>
            <ActionForm action={saveAccountAction.bind(null, account?.id ?? null)} className="space-y-4">
              {canManage && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2"><label className="label" htmlFor="acc-name">Account name</label><input id="acc-name" name="name" defaultValue={account?.name ?? ""} required className="input" /></div>
                  </div>

                  <fieldset className="rounded-md border border-slate-200 bg-slate-50 p-3">
                    <legend className="px-1 text-sm font-semibold">Customer account hierarchy</legend>
                    <p className="mb-2 text-xs text-slate-500">Mirror the customer&apos;s own structure: a parent company and its regional, business-unit or vertical subsidiaries. (Your internal Business Unit is set separately below.)</p>
                    <input type="hidden" name="hierarchy_role" value={role} />
                    <div className="mb-3 flex flex-wrap gap-4 text-sm" role="radiogroup" aria-label="Account hierarchy role">
                      <label className="flex items-center gap-1.5"><input type="radio" name="hierarchy_role_ui" checked={role === "top"} onChange={() => pickRole("top")} /> Top-level / Parent account</label>
                      <label className={`flex items-center gap-1.5 ${kids > 0 ? "text-slate-400" : ""}`} title={kids > 0 ? "This account already has child accounts" : undefined}>
                        <input type="radio" name="hierarchy_role_ui" checked={role === "child"} disabled={kids > 0} onChange={() => pickRole("child")} /> Child account
                      </label>
                    </div>
                    {role === "top" ? (
                      <div>
                        <label className="label" htmlFor="acc-dim">Child accounts are categorized by <span className="font-normal text-slate-400">(optional)</span></label>
                        <input id="acc-dim" name="child_dimension_type" list="dim-suggestions" value={dimension} onChange={(e) => setDimension(e.target.value)} maxLength={40} placeholder="e.g. Geography, Region, Industry Vertical, or your own" className="input" />
                        <datalist id="dim-suggestions">{CHILD_DIMENSIONS.map((d) => <option key={d} value={d} />)}</datalist>
                        {kids > 0 && <p className="mt-1 text-xs text-slate-500">Parent of {kids} child account(s).</p>}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="label" htmlFor="acc-parent">Parent account</label>
                          <select id="acc-parent" name="parent_account_id" value={parentId} onChange={(e) => pickParent(e.target.value)} required className="input">
                            <option value="">Choose a parent…</option>
                            {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                          {parents.length === 0 && <p className="mt-1 text-xs text-amber-700">No top-level accounts in your view yet.</p>}
                        </div>
                        <div><label className="label" htmlFor="acc-seg">Child segment / slice{parent?.dimension ? ` (${parent.dimension})` : ""}</label>
                          <input id="acc-seg" name="child_segment_label" list="seg-suggestions" defaultValue={account?.child_segment_label ?? ""} maxLength={60} placeholder="e.g. Germany, North, Automobile" className="input" />
                          <datalist id="seg-suggestions">{segOptions.map((s) => <option key={s} value={s} />)}</datalist>
                        </div>
                      </div>
                    )}
                  </fieldset>

                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="label" htmlFor="acc-owner">Account owner / CSM</label>
                      <select id="acc-owner" name="owner_id" value={owner} onChange={(e) => { setOwner(e.target.value); setInherited(false); }} className="input">
                        <option value="">Unassigned</option>
                        {ownerOpts.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                      </select>
                      {role === "child" && parent && inherited && owner === String(parent.owner_id) && (
                        <p className="mt-1 text-xs text-indigo-600">Defaulted to Parent Account CSM — you can override below as an exception.</p>
                      )}
                      {isException && <p className="mt-1 text-xs text-amber-700">Exception CSM: differs from the Parent account&apos;s CSM ({parent?.owner_name ?? "unassigned"}). The Parent owner still sees this account.</p>}
                      {account && kids > 0 && role === "top" && ownerChanged && (
                        <label className="mt-2 flex items-start gap-2 text-xs">
                          <input type="checkbox" name="cascade_children" value="1" defaultChecked className="mt-0.5" />
                          <span>Also update child accounts that currently share this CSM <span className="text-slate-400">(children assigned to a different, exception CSM are left alone)</span></span>
                        </label>
                      )}
                    </div>
                    <div><label className="label" htmlFor="acc-bu">Internal Business Unit <span className="font-normal text-slate-400">(your team)</span></label>
                      <select id="acc-bu" name="bu_id" defaultValue={account?.bu_id ?? ""} className="input">
                        <option value="">—</option>
                        {bus.map((o) => <option key={o.id} value={o.id}>{o.label ?? o.name}</option>)}
                      </select></div>
                    <div><label className="label" htmlFor="renewal_date">Renewal date</label>
                      <input id="renewal_date" name="renewal_date" type="date" value={renewal} onChange={(e) => setRenewal(e.target.value)} className="input" />
                      {countdown != null && <p className={`mt-1 text-xs ${countdown < 0 ? "text-red-600" : "text-slate-500"}`}>Renewal {renewalCountdownText(countdown)}{daysMetric ? ` · ${daysMetric.name} follows this date` : ""}</p>}
                    </div>
                  </div>
                </>
              )}
              {metrics.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Health metrics</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {metrics.map((m) => (
                      <div key={m.id}>
                        <label className="label" htmlFor={`metric_${m.id}`}>{m.name}{m.id === daysMetric?.id && countdown != null ? " (automatic)" : !m.editable && " (import / admin only)"}</label>
                        {m.id === daysMetric?.id && countdown != null ? (
                          // counted from the Renewal Date: shown, never submitted, so it cannot be typed over
                          <>
                            <div id={`metric_${m.id}`} role="status" aria-live="polite"
                              className={`input flex items-center justify-between bg-slate-50 ${countdown < 0 ? "text-red-700" : "text-slate-700"}`}>
                              <span className="font-medium tabular-nums">{countdown}</span>
                              <span className="text-xs text-indigo-600">⟳ from Renewal Date</span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              {countdown < 0 ? `Renewal date ${renewalCountdownText(countdown)}. ` : "Counts down by itself every day. "}
                              {canManage ? "Change the Renewal Date above to change it." : "Ask an admin or manager to change the Renewal Date."}
                            </p>
                          </>
                        ) : m.id === daysMetric?.id ? (
                          <>
                            <input
                              id={`metric_${m.id}`} name={`metric_${m.id}`} type="number" step="1" className="input"
                              value={days} onChange={(e) => setDays(e.target.value)} disabled={!m.editable}
                            />
                            {m.editable && <p className="mt-1 text-xs text-slate-500">No Renewal Date yet, so this number stays as typed.{canManage ? " Set a Renewal Date above and it will count down by itself." : ""}</p>}
                          </>
                        ) : (
                          <MetricInput m={m} name={`metric_${m.id}`} defaultValue={values[m.id] ?? ""} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Close</button>
                <Submit>Save</Submit>
              </div>
            </ActionForm>
          </div>
        </div>
      )}
    </>
  );
}
