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

export interface RuleEditorRule {
  id: number; name: string; points: number; flag: "none" | "yellow" | "red"; active: boolean; condition: ConditionNode;
  recommendation?: string; raise_alert?: boolean; kind?: "metric" | "score_drop"; drop_points?: number | null; lookback_days?: number | null;
}

export function RuleEditor({
  metrics, rule, onDone,
}: {
  metrics: RBMetric[];
  rule?: RuleEditorRule;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<"metric" | "score_drop">(rule?.kind ?? "metric");
  const [name, setName] = useState(rule?.name ?? "");
  const [points, setPoints] = useState(String(rule?.points ?? -10));
  const [flag, setFlag] = useState(rule?.flag ?? "none");
  const [active, setActive] = useState(rule?.active ?? true);
  const [recommendation, setRecommendation] = useState(rule?.recommendation ?? "");
  const [raiseAlert, setRaiseAlert] = useState(rule?.raise_alert ?? (rule ? rule.flag !== "none" : false));
  const [dropPoints, setDropPoints] = useState(String(rule?.drop_points ?? 20));
  const [lookback, setLookback] = useState(String(rule?.lookback_days ?? 7));
  const emptyRoot = (): Group => ({ type: "group", op: "AND", children: [defaultCond(metrics)] });
  const root: Group = rule?.condition.type === "group" && rule.condition.children.length ? rule.condition
    : rule && rule.condition.type === "cond" ? { type: "group", op: "AND", children: [rule.condition] } : emptyRoot();
  const [cond, setCond] = useState<Group>(root);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const drop = kind === "score_drop";

  if (metrics.length === 0 && !drop) return <p className="muted">Define metrics in the Metric Registry first.</p>;

  const flagName = flag === "red" ? "Red" : "Amber";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Rule type">
        <span className="text-xs text-slate-500">Rule type</span>
        <div className="inline-flex overflow-hidden rounded-md border border-slate-300">
          {([["metric", "Metric rule"], ["score_drop", "Score drop (trend alert)"]] as const).map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
              className={`px-3 py-1 text-xs font-semibold ${kind === k ? "bg-indigo-600 text-white" : "bg-white text-slate-600"}`}>{l}</button>
          ))}
        </div>
        <span className="text-xs text-slate-400">{drop ? "Watches the health score itself; gives no points." : "Adds or deducts points when metric values match."}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-6">
        <div className="md:col-span-3"><label className="label">Rule name</label><input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder={drop ? "e.g. Sharp health drop" : "e.g. Renewal at risk"} /></div>
        {!drop && <div><label className="label">Points (− deduct / + add)</label><input type="number" className="input" required value={points} onChange={(e) => setPoints(e.target.value)} /></div>}
        <div><label className="label">Flag</label>
          <select className="input" value={flag} onChange={(e) => {
            const f = e.target.value as typeof flag;
            if (flag === "none" && f !== "none") setRaiseAlert(true); // choosing a flag turns alerts on (can be unticked)
            setFlag(f);
          }}><option value="none">No flag</option><option value="yellow">Flag Amber</option><option value="red">Flag Red</option></select></div>
        <div className="flex items-end pb-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active</label></div>
      </div>
      {drop ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
          <span>Alert when health drops by at least</span>
          <input type="number" min={1} max={100} step={1} aria-label="Points dropped" className="input w-20" value={dropPoints} onChange={(e) => setDropPoints(e.target.value)} />
          <span>points within</span>
          <input type="number" min={1} max={365} step={1} aria-label="Days" className="input w-20" value={lookback} onChange={(e) => setLookback(e.target.value)} />
          <span>days</span>
          <span className="w-full text-xs text-slate-500">Compared with the highest score the account had in that period. The flag (if any) sets the status while the drop lasts; no points are added or deducted.</span>
        </div>
      ) : <GroupEditor g={cond} metrics={metrics} onChange={setCond} depth={0} />}
      <div>
        <label className="label">Recommended action <span className="font-normal text-slate-400">(optional, shown to the account owner when the rule fires)</span></label>
        <textarea className="input" rows={2} maxLength={500} value={recommendation} onChange={(e) => setRecommendation(e.target.value)}
          placeholder={drop ? "e.g. Investigate adoption and support issues; schedule a recovery call within 48 hours." : "e.g. Schedule a recovery call with the executive sponsor within 7 days."} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={drop || raiseAlert} disabled={drop} onChange={(e) => setRaiseAlert(e.target.checked)} /> Raise an alert when this rule fires
        <span className="text-xs text-slate-400">{drop ? "(always on for score drops)" : "(someone must acknowledge and resolve it; it closes by itself when the rule stops firing)"}</span></label>
      <div className="flex items-center gap-3">
        <button type="button" className="btn-primary" disabled={pending} onClick={() => start(async () => {
          const r = await saveRuleAction(rule?.id ?? null, drop
            ? { kind, name, points: 0, flag, active, condition: { type: "group", op: "AND", children: [] }, recommendation, raise_alert: true, drop_points: Number(dropPoints), lookback_days: Number(lookback) }
            : { kind, name, points: Number(points), flag, active, condition: cond, recommendation, raise_alert: raiseAlert });
          setMsg(r);
          if (r?.ok) {
            router.refresh();
            if (!rule) { setName(""); setPoints("-10"); setFlag("none"); setRecommendation(""); setRaiseAlert(false); setCond(emptyRoot()); setKind("metric"); }
            onDone?.();
          }
        })}>{pending ? "Saving…" : rule ? "Save rule" : "Add rule"}</button>
        <span className="text-xs text-slate-500">→ {drop ? `alert when health falls ${dropPoints || "?"}+ points in ${lookback || "?"} days` : `${Number(points) > 0 ? "+" : ""}${points || 0} points`}{flag !== "none" ? ` & Flag ${flagName}` : ""}</span>
        {msg?.error && <span className="text-sm text-rose-600">{msg.error}</span>}
        {msg?.ok && <span className="text-sm text-emerald-700">{msg.ok}</span>}
      </div>
    </div>
  );
}
