"use client";
import { useState } from "react";
import { RuleEditor, type RBMetric, type RuleEditorRule } from "./rule-builder";
import { ConfirmSubmit } from "./forms";
import { deleteRuleAction, toggleRuleAction } from "@/app/actions/config";

export function RuleRow({ metrics, rule, text, hits }: {
  metrics: RBMetric[]; text: string; hits: number;
  rule: RuleEditorRule & { recommendation: string; raise_alert: boolean };
}) {
  const [edit, setEdit] = useState(false);
  return (
    <div className={`border-b border-slate-100 py-3 ${rule.active ? "" : "opacity-60"}`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-medium">{rule.name} {!rule.active && <span className="text-xs text-slate-500">(inactive)</span>}</div>
          {rule.kind === "score_drop" ? (
            <div className="mt-0.5 font-mono text-xs text-slate-600"><span className="mr-1 rounded bg-indigo-50 px-1 font-sans font-semibold text-indigo-700">Score drop</span>IF health drops by ≥ {rule.drop_points} points within {rule.lookback_days} days → alert{rule.flag !== "none" && <> &amp; Flag {rule.flag === "red" ? "Red" : "Amber"}</>} (no points)</div>
          ) : <div className="mt-0.5 font-mono text-xs text-slate-600">IF {text} → <span className={rule.points < 0 ? "text-rose-600" : "text-emerald-600"}>{rule.points > 0 ? "+" : ""}{rule.points} pts</span>{rule.flag !== "none" && <> &amp; Flag {rule.flag === "red" ? "Red" : "Amber"}</>}{rule.raise_alert && <> &amp; <span className="font-semibold text-indigo-700">alert</span></>}</div>}
          {rule.recommendation && <div className="mt-1 text-xs text-slate-600"><span className="font-semibold text-indigo-700">Recommended action:</span> {rule.recommendation}</div>}
        </div>
        <span className="text-xs text-slate-400">fires on {hits} account(s)</span>
        <button className="btn-ghost" onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit"}</button>
        <form action={toggleRuleAction.bind(null, rule.id)}><button className="btn-ghost">{rule.active ? "Deactivate" : "Activate"}</button></form>
        <form action={deleteRuleAction.bind(null, rule.id)}><ConfirmSubmit className="btn-ghost text-rose-600">Delete</ConfirmSubmit></form>
      </div>
      {edit && <div className="mt-3"><RuleEditor metrics={metrics} rule={rule} onDone={() => setEdit(false)} /></div>}
    </div>
  );
}
