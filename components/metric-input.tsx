"use client";
import type { MetricFormat } from "@/lib/types";

export interface MetricLite { id: number; name: string; format: MetricFormat; options: string[]; editable: boolean; editable_by: "admin" | "csm" }

export function MetricInput({ m, name, defaultValue, className = "input" }: { m: MetricLite; name: string; defaultValue: string; className?: string }) {
  if (m.format === "picklist")
    return (
      <select name={name} defaultValue={defaultValue} className={className} disabled={!m.editable}>
        <option value="">—</option>
        {m.options.map((o) => <option key={o}>{o}</option>)}
      </select>
    );
  if (m.format === "boolean")
    return (
      <select name={name} defaultValue={defaultValue} className={className} disabled={!m.editable}>
        <option value="">—</option><option>Yes</option><option>No</option>
      </select>
    );
  return (
    <div className="relative">
      {m.format === "currency" && <span className="pointer-events-none absolute left-2 top-1.5 text-sm text-slate-400">$</span>}
      <input name={name} type="number" step="any" defaultValue={defaultValue} className={`${className} ${m.format === "currency" ? "pl-5" : ""} ${m.format === "percent" ? "pr-6" : ""}`} disabled={!m.editable} />
      {m.format === "percent" && <span className="pointer-events-none absolute right-2 top-1.5 text-sm text-slate-400">%</span>}
    </div>
  );
}
