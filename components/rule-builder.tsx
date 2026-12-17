"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveRuleAction } from "@/app/actions/config";
import { comparatorsFor, isNumericFormat } from "@/lib/metric-utils";
import type { Comparator, ConditionNode, MetricFormat } from "@/lib/types";

export interface RBMetric { id: number; name: string; format: MetricFormat; options: string[] }
type Group = Extract<ConditionNode, { type: "group" }>;
type Cond = Extract<ConditionNode, { type: "cond" }>;

const UNIT: Partial<Record<MetricFormat, string>> = { percent: "%", currency: "$" };

function defaultCond(metrics: RBMetric[]): Cond {
  const m = metrics[0];
  return { type: "cond", metricId: m?.id ?? 0, cmp: m && isNumericFormat(m.format) ? "<" : "==", value: m ? defaultValue(m) : "" };
}
function defaultValue(m: RBMetric) {
  return m.format === "picklist" ? m.options[0] ?? "" : m.format === "boolean" ? "No" : "";
}

function CondEditor({ c, metrics, onChange, onRemove }: { c: Cond; metrics: RBMetric[]; onChange: (c: Cond) => void; onRemove: () => void }) {
  const m = metrics.find((x) => x.id === c.metricId);
  const renderValue = (v: string, k: "value" | "value2") => {
    if (!m) return null;
    if (m.format === "picklist")
      return <select className="input w-40" value={v} onChange={(e) => onChange({ ...c, [k]: e.target.value })}>{m.options.map((o) => <option key={o}>{o}</option>)}</select>;
    if (m.format === "boolean")
      return <select className="input w-24" value={v} onChange={(e) => onChange({ ...c, [k]: e.target.value })}><option>Yes</option><option>No</option></select>;
    return (
      <div className="flex items-center gap-1">
        {m.format === "currency" && <span className="text-sm text-slate-400">$</span>}
        <input type="number" step="any" className="input w-28" value={v} onChange={(e) => onChange({ ...c, [k]: e.target.value })} />
        {m.format === "percent" && <span className="text-sm text-slate-400">%</span>}
      </div>
    );
  };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white p-2">
      <span className="text-xs font-semibold text-slate-400">IF</span>
      <select className="input w-56" value={c.metricId} onChange={(e) => {
        const nm = metrics.find((x) => x.id === Number(e.target.value))!;
        onChange({ type: "cond", metricId: nm.id, cmp: comparatorsFor(nm.format)[0] === "<" ? "<" : "==", value: defaultValue(nm) });
      }}>
        {!m && <option value={c.metricId}>[deleted metric]</option>}
        {metrics.map((x) => <option key={x.id} value={x.id}>{x.name}{UNIT[x.format] ? ` (${UNIT[x.format]})` : ""}</option>)}
      </select>
      <select className="input w-28" value={c.cmp} onChange={(e) => onChange({ ...c, cmp: e.target.value as Comparator, value2: e.target.value === "between" ? c.value2 ?? "" : undefined })}>
        {(m ? comparatorsFor(m.format) : (["=="] as Comparator[])).map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {renderValue(c.value, "value")}
      {c.cmp === "between" && <><span className="text-xs text-slate-500">and</span>{renderValue(c.value2 ?? "", "value2")}</>}
      <button type="button" className="ml-auto text-xs text-rose-600 hover:underline" onClick={onRemove}>remove</button>
    </div>
  );
}

function GroupEditor({ g, metrics, onChange, onRemove, depth }: { g: Group; metrics: RBMetric[]; onChange: (g: Group) => void; onRemove?: () => void; depth: number }) {
  const set = (i: number, n: ConditionNode) => onChange({ ...g, children: g.children.map((c, j) => (j === i ? n : c)) });
  const del = (i: number) => onChange({ ...g, children: g.children.filter((_, j) => j !== i) });
  return (
    <div className={`space-y-2 rounded-lg border p-3 ${depth % 2 ? "border-indigo-200 bg-indigo-50/40" : "border-slate-200 bg-slate-50"}`}>
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-500">Match</span>
        <div className="inline-flex overflow-hidden rounded-md border border-slate-300">
          {(["AND", "OR"] as const).map((op) => (
            <button key={op} type="button" onClick={() => onChange({ ...g, op })}
              className={`px-3 py-1 text-xs font-semibold ${g.op === op ? "bg-indigo-600 text-white" : "bg-white text-slate-600"}`}>{op}</button>
          ))}
        </div>
        <span className="text-xs text-slate-500">{g.op === "AND" ? "all of the following" : "any of the following"}</span>
        {onRemove && <button type="button" className="ml-auto text-xs text-rose-600 hover:underline" onClick={onRemove}>remove group</button>}
      </div>
      {g.children.map((c, i) => (
        <div key={i}>
          {i > 0 && <div className="py-0.5 pl-2 text-[11px] font-bold text-indigo-600">{g.op}</div>}
          {c.type === "group"
            ? <GroupEditor g={c} metrics={metrics} depth={depth + 1} onChange={(n) => set(i, n)} onRemove={() => del(i)} />
            : <CondEditor c={c} metrics={metrics} onChange={(n) => set(i, n)} onRemove={() => del(i)} />}
        </div>
      ))}
      <div className="flex gap-3 pt-1">
        <button type="button" className="text-xs font-medium text-indigo-600 hover:underline" onClick={() => onChange({ ...g, children: [...g.children, defaultCond(metrics)] })}>+ condition</button>
        {depth < 4 && <button type="button" className="text-xs font-medium text-indigo-600 hover:underline" onClick={() => onChange({ ...g, children: [...g.children, { type: "group", op: g.op === "AND" ? "OR" : "AND", children: [defaultCond(metrics)] }] })}>+ nested group</button>}
      </div>
    </div>
  );
}

export function RuleEditor({
  metrics, rule, onDone,
}: {
  metrics: RBMetric[];
  rule?: { id: number; name: string; points: number; flag: "none" | "yellow" | "red"; active: boolean; condition: ConditionNode; recommendation?: string; raise_alert?: boolean };
  onDone?: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(rule?.name ?? "");
  const [points, setPoints] = useState(String(rule?.points ?? -10));
  const [flag, setFlag] = useState(rule?.flag ?? "none");
  const [active, setActive] = useState(rule?.active ?? true);
  const [recommendation, setRecommendation] = useState(rule?.recommendation ?? "");
  const [raiseAlert, setRaiseAlert] = useState(rule?.raise_alert ?? (rule ? rule.flag !== "none" : false));
  const root: Group = rule?.condition.type === "group" ? rule.condition : rule ? { type: "group", op: "AND", children: [rule.condition] } : { type: "group", op: "AND", children: [defaultCond(metrics)] };
  const [cond, setCond] = useState<Group>(root);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  if (metrics.length === 0) return <p className="muted">Define metrics in the Metric Registry first.</p>;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-6">
        <div className="md:col-span-3"><label className="label">Rule name</label><input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Renewal at risk" /></div>
        <div><label className="label">Points (− deduct / + add)</label><input type="number" className="input" required value={points} onChange={(e) => setPoints(e.target.value)} /></div>
        <div><label className="label">Flag</label>
          <select className="input" value={flag} onChange={(e) => {
            const f = e.target.value as typeof flag;
            if (flag === "none" && f !== "none") setRaiseAlert(true); // choosing a flag turns alerts on (can be unticked)
            setFlag(f);
          }}><option value="none">No flag</option><option value="yellow">Flag Amber</option><option value="red">Flag Red</option></select></div>
        <div className="flex items-end pb-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active</label></div>
      </div>
      <GroupEditor g={cond} metrics={metrics} onChange={setCond} depth={0} />
      <div>
        <label className="label">Recommended action <span className="font-normal text-slate-400">(optional, shown to the account owner when the rule fires)</span></label>
        <textarea className="input" rows={2} maxLength={500} value={recommendation} onChange={(e) => setRecommendation(e.target.value)}
          placeholder="e.g. Schedule a recovery call with the executive sponsor within 7 days." />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={raiseAlert} onChange={(e) => setRaiseAlert(e.target.checked)} /> Raise an alert when this rule fires
        <span className="text-xs text-slate-400">(someone must acknowledge and resolve it; it closes by itself when the rule stops firing)</span></label>
      <div className="flex items-center gap-3">
        <button type="button" className="btn-primary" disabled={pending} onClick={() => start(async () => {
          const r = await saveRuleAction(rule?.id ?? null, { name, points: Number(points), flag, active, condition: cond, recommendation, raise_alert: raiseAlert });
          setMsg(r);
          if (r?.ok) {
            router.refresh();
            if (!rule) { setName(""); setPoints("-10"); setFlag("none"); setRecommendation(""); setRaiseAlert(false); setCond({ type: "group", op: "AND", children: [defaultCond(metrics)] }); }
            onDone?.();
          }
        })}>{pending ? "Saving…" : rule ? "Save rule" : "Add rule"}</button>
        <span className="text-xs text-slate-500">→ {Number(points) > 0 ? "+" : ""}{points || 0} points{flag !== "none" ? ` & Flag ${flag[0].toUpperCase() + flag.slice(1)}` : ""}</span>
        {msg?.error && <span className="text-sm text-rose-600">{msg.error}</span>}
        {msg?.ok && <span className="text-sm text-emerald-700">{msg.ok}</span>}
      </div>
    </div>
  );
}
