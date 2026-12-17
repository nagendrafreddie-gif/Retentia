"use client";
import { useState } from "react";
import { ActionForm, Submit, ConfirmSubmit } from "./forms";
import { MetricFields } from "./metric-form";
import { deleteMetricAction, moveMetricAction, updateMetricAction } from "@/app/actions/config";
import { FORMAT_LABEL } from "@/lib/metric-utils";
import { categoryLabel } from "@/lib/categories";
import type { MetricFormat } from "@/lib/types";

export function MetricRow({ m, used }: { m: { id: number; name: string; kind: string; format: MetricFormat; direction: string; editable_by: string; options: string[]; description: string; values: number; category: string }; used: number }) {
  const [edit, setEdit] = useState(false);
  return (
    <div className="border-b border-slate-100 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-col">
          <form action={moveMetricAction.bind(null, m.id, -1)}><button className="text-xs text-slate-400 hover:text-slate-700">▲</button></form>
          <form action={moveMetricAction.bind(null, m.id, 1)}><button className="text-xs text-slate-400 hover:text-slate-700">▼</button></form>
        </div>
        <div className="min-w-48 flex-1">
          <div className="font-medium">{m.name}</div>
          <div className="text-xs text-slate-500">{m.description}</div>
        </div>
        <div className="text-xs text-slate-600 w-36">{FORMAT_LABEL[m.format]}{m.options.length ? <div className="text-slate-400">{m.options.join(" / ")}</div> : null}</div>
        <div className="text-xs w-24 capitalize">{m.kind}</div>
        <div className="text-xs w-24"><span className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">{categoryLabel(m.category)}</span></div>
        <div className="text-xs w-28">{m.direction === "higher" ? "↑ Higher better" : "↓ Lower better"}</div>
        <div className="text-xs w-36">{m.editable_by === "csm" ? "CSM & Manager" : "Import / Admin only"}</div>
        <div className="text-xs w-28 text-slate-400">{m.values} values · {used} rules</div>
        <button className="btn-ghost" onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit"}</button>
        <ActionForm action={deleteMetricAction.bind(null, m.id)}><ConfirmSubmit className="btn-ghost text-rose-600">Delete</ConfirmSubmit></ActionForm>
      </div>
      {edit && (
        <ActionForm action={updateMetricAction.bind(null, m.id)} className="mt-3 rounded-md bg-slate-50 p-4">
          <MetricFields d={m} />
          <p className="mt-2 text-xs text-slate-500">Changing between numeric and non-numeric formats clears stored values for this metric.</p>
          <div className="mt-3"><Submit>Save metric</Submit></div>
        </ActionForm>
      )}
    </div>
  );
}
