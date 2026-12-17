"use client";
import { useState } from "react";
import { FORMAT_LABEL } from "@/lib/metric-utils";
import { CATEGORY_LABEL, METRIC_CATEGORIES } from "@/lib/categories";
import type { MetricFormat } from "@/lib/types";

export interface MetricFormDefaults {
  name?: string; kind?: string; format?: MetricFormat; direction?: string; editable_by?: string; options?: string[]; description?: string; category?: string;
}

/** Field set used by both the registry page and the import "create metric from column" flow. */
export function MetricFields({ d = {} }: { d?: MetricFormDefaults }) {
  const [format, setFormat] = useState<MetricFormat>(d.format ?? "number");
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <div><label className="label">Name</label><input name="name" defaultValue={d.name ?? ""} required className="input" /></div>
      <div><label className="label">Type</label>
        <select name="kind" defaultValue={d.kind ?? "quantitative"} className="input"><option value="quantitative">Quantitative</option><option value="qualitative">Qualitative</option></select></div>
      <div><label className="label">Format / Unit</label>
        <select name="format" value={format} onChange={(e) => setFormat(e.target.value as MetricFormat)} className="input">
          {(Object.keys(FORMAT_LABEL) as MetricFormat[]).map((f) => <option key={f} value={f}>{FORMAT_LABEL[f]}</option>)}
        </select></div>
      <div><label className="label">Goal direction</label>
        <select name="direction" defaultValue={d.direction ?? "higher"} className="input"><option value="higher">Higher is Better</option><option value="lower">Lower is Better</option></select></div>
      <div><label className="label">Editable by</label>
        <select name="editable_by" defaultValue={d.editable_by ?? "admin"} className="input"><option value="admin">Data Import / Admin Only</option><option value="csm">CSM &amp; Manager Updatable</option></select></div>
      <div><label className="label">Category</label>
        <select name="category" defaultValue={d.category ?? "other"} className="input">
          {METRIC_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select></div>
      <div className="md:col-span-2"><label className="label">Description</label><input name="description" defaultValue={d.description ?? ""} className="input" /></div>
      {format === "picklist" && (
        <div className="md:col-span-3"><label className="label">Picklist options (comma or newline separated, best → worst)</label>
          <textarea name="options" defaultValue={(d.options ?? []).join(", ")} rows={2} className="input" required /></div>
      )}
    </div>
  );
}
