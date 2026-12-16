"use client";

import { useEffect, useRef, useState } from "react";
import { PLAN_SEATS, planRangeLabel } from "@/lib/plans";

/** OBS-0007: plan tier + seat limit. Picking a tier sets the seat limit to that tier's minimum. */
export function PlanSeatFields({
  plans, plan, seats, seatsUsed, idPrefix = "plan",
}: { plans: readonly string[]; plan: string; seats: number; seatsUsed?: number; idPrefix?: string }) {
  const [tier, setTier] = useState(plan);
  const [value, setValue] = useState(String(seats));
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // follow ActionForm's reset() after a successful submit
    const f = input.current?.form;
    if (!f) return;
    const onReset = () => { setTier(plan); setValue(String(seats)); };
    f.addEventListener("reset", onReset);
    return () => f.removeEventListener("reset", onReset);
  }, [plan, seats]);
  const r = PLAN_SEATS[tier];
  const n = Number(value);
  const over = seatsUsed != null && Number.isFinite(n) && n > 0 && seatsUsed > n;
  return (
    <>
      <div>
        <label className="label" htmlFor={`${idPrefix}-tier`}>Plan tier</label>
        <select id={`${idPrefix}-tier`} name="plan_tier" value={tier} className="input"
          onChange={(e) => { const p = e.target.value; setTier(p); if (PLAN_SEATS[p]) setValue(String(PLAN_SEATS[p][0])); }}>
          {plans.map((p) => <option key={p} value={p}>{p}{planRangeLabel(p) ? ` (${planRangeLabel(p)})` : ""}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-seats`}>Seat limit{seatsUsed != null ? ` (used: ${seatsUsed})` : ""}</label>
        <input ref={input} id={`${idPrefix}-seats`} name="seat_limit" type="number" required className="input"
          min={r?.[0] ?? 1} max={r?.[1] ?? 100000} value={value} onChange={(e) => setValue(e.target.value)} />
        {over && <p className="mt-1 text-xs text-amber-700">{seatsUsed} users are active: no one new can be added or re-enabled until it drops to {n}.</p>}
      </div>
    </>
  );
}
