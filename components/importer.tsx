"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "@e965/xlsx";
import { importAccountsAction, type ImportResult, type ImportRow } from "@/app/actions/import";
import { createMetricAction } from "@/app/actions/config";
import { createLookupAction } from "@/app/actions/org";
import { MetricFields, type MetricFormDefaults } from "./metric-form";
import { FORMAT_LABEL } from "@/lib/metric-utils";
import type { Metric, MetricFormat } from "@/lib/types";

interface M { id: number; name: string; format: MetricFormat }
interface Opt { id: number; name: string; email?: string }
type Cell = { v: unknown; w?: string };
type Target = "" | "name" | "owner" | "bu" | "renewal" | "parent" | "segment" | `m:${number}`;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function guessTarget(header: string, metrics: M[]): Target {
  const h = norm(header);
  const m = metrics.find((x) => norm(x.name) === h);
  if (m) return `m:${m.id}`;
  if (["accountname", "account", "customer", "customername", "company", "client", "clientname"].includes(h)) return "name";
  if (["accountowner", "owner", "csm", "accountowneremail", "owneremail", "accountmanager"].includes(h)) return "owner";
  if (["parentaccountname", "parentaccount", "parent", "parentcompany", "parentname"].includes(h)) return "parent";
  if (["childsegmentlabel", "childsegment", "segmentlabel", "slice", "childslice"].includes(h)) return "segment";
  if (["businessunit", "internalbusinessunit", "bu", "team", "region", "pod"].includes(h)) return "bu";
  if (["renewaldate", "renewal", "contractend", "contractenddate"].includes(h)) return "renewal";
  return "";
}

function guessMetric(header: string, values: Cell[]): MetricFormDefaults {
  const vals = values.map((c) => c.v).filter((v) => v !== null && v !== undefined && String(v).trim() !== "");
  const ws = values.map((c) => c.w ?? "").filter(Boolean);
  const strs = vals.map((v) => String(v).trim());
  const lower = new Set(strs.map((s) => s.toLowerCase()));
  let format: MetricFormat = "number";
  let options: string[] = [];
  if (strs.length && [...lower].every((s) => ["yes", "no", "y", "n", "true", "false"].includes(s))) format = "boolean";
  else if (vals.length && vals.every((v) => typeof v === "number" || !isNaN(Number(String(v).replace(/[,$%\s]/g, ""))))) {
    if (/%|rate|percent|pct/i.test(header) || ws.some((w) => w.trim().endsWith("%"))) format = "percent";
    else if (/arr|mrr|revenue|\$|amount|value|acv/i.test(header) || ws.some((w) => w.includes("$"))) format = "currency";
  } else {
    format = "picklist";
    options = [...new Set(strs)].slice(0, 25);
  }
  const lowerBetter = /attrition|churn|escalation|ticket|incident|days overdue|risk/i.test(header);
  return {
    name: header.replace(/\s*\((%|#|\$)\)\s*$/, "").trim(), format, options,
    kind: format === "picklist" || format === "boolean" ? "qualitative" : "quantitative",
    direction: lowerBetter ? "lower" : "higher", editable_by: format === "picklist" || format === "boolean" ? "csm" : "admin",
  };
}

export function Importer({ metrics: initialMetrics, users, bus: initialBus }: { metrics: M[]; users: Opt[]; bus: Opt[] }) {
  const router = useRouter();
  const [metrics, setMetrics] = useState(initialMetrics);
  const [bus, setBus] = useState(initialBus);
  const [fileName, setFileName] = useState("");
  const [wb, setWb] = useState<XLSX.WorkBook | null>(null);
  const [sheet, setSheet] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Cell[][]>([]);
  const [map, setMap] = useState<Target[]>([]);
  const [ownerMap, setOwnerMap] = useState<Record<string, string>>({});
  const [buMap, setBuMap] = useState<Record<string, string>>({});
  const [defaultOwner, setDefaultOwner] = useState("");
  const [defaultBu, setDefaultBu] = useState("");
  const [blankClears, setBlankClears] = useState(false);
  const [creating, setCreating] = useState<number | null>(null);
  const [createErr, setCreateErr] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [parseErr, setParseErr] = useState("");
  const [pending, start] = useTransition();
  // pick up server-side changes (new units / metrics) after router.refresh()
  useEffect(() => setBus(initialBus), [initialBus]);
  useEffect(() => setMetrics(initialMetrics), [initialMetrics]);

  function loadSheet(book: XLSX.WorkBook, name: string, ms = metrics) {
    const ws = book.Sheets[name];
    const ref = ws["!ref"];
    if (!ref) { setHeaders([]); setRows([]); return; }
    const range = XLSX.utils.decode_range(ref);
    const grid: Cell[][] = [];
    for (let r = range.s.r; r <= range.e.r; r++) {
      const row: Cell[] = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })] as XLSX.CellObject | undefined;
        let v: unknown = cell?.v ?? null;
        if (v instanceof Date) v = v.toISOString().slice(0, 10);
        row.push({ v, w: cell?.w });
      }
      grid.push(row);
    }
    const hdr = (grid[0] ?? []).map((c, i) => (c.v == null || String(c.v).trim() === "" ? `Column ${i + 1}` : String(c.v).trim()));
    const body = grid.slice(1).filter((r) => r.some((c) => c.v !== null && String(c.v).trim() !== ""));
    setSheet(name);
    setHeaders(hdr);
    setRows(body);
    setMap(hdr.map((h) => guessTarget(h, ms)));
    setResult(null);
  }

  async function onFile(f: File | undefined) {
    setParseErr(""); setResult(null);
    if (!f) return;
    try {
      const buf = await f.arrayBuffer();
      const book = XLSX.read(buf, { type: "array", cellDates: true });
      setWb(book);
      setFileName(f.name);
      loadSheet(book, book.SheetNames[0]);
    } catch (e) {
      setParseErr(`Could not read file: ${(e as Error).message}`);
    }
  }

  const col = (t: Target) => map.indexOf(t);
  const nameCol = col("name"), ownerCol = col("owner"), buCol = col("bu"), renewalCol = col("renewal"), parentCol = col("parent"), segCol = col("segment");

  const distinct = (c: number) => (c < 0 ? [] : [...new Set(rows.map((r) => String(r[c]?.v ?? "").trim()).filter(Boolean))].sort());
  const ownerVals = useMemo(() => distinct(ownerCol), [rows, ownerCol]); // eslint-disable-line react-hooks/exhaustive-deps
  const buVals = useMemo(() => distinct(buCol), [rows, buCol]); // eslint-disable-line react-hooks/exhaustive-deps

  const ownerFor = (val: string) => {
    if (ownerMap[val] !== undefined) return ownerMap[val];
    const n = val.toLowerCase();
    const u = users.find((x) => x.email?.toLowerCase() === n || x.name.toLowerCase() === n);
    return u ? String(u.id) : "";
  };
  const buFor = (val: string) => {
    if (buMap[val] !== undefined) return buMap[val];
    const b = bus.find((x) => x.name.toLowerCase() === val.toLowerCase());
    return b ? String(b.id) : "";
  };

  async function createBu(val: string) {
    const fd = new FormData();
    fd.set("name", val);
    await createLookupAction("business_units", null, fd);
    // refetch by reloading page data
    router.refresh();
    setBus((b) => (b.some((x) => x.name.toLowerCase() === val.toLowerCase()) ? b : [...b, { id: -1, name: val }]));
  }

  function build(): ImportRow[] {
    return rows.map((r) => {
      const row: ImportRow = { name: String(r[nameCol]?.v ?? "").trim(), metrics: {} };
      if (ownerCol >= 0) {
        const raw = String(r[ownerCol]?.v ?? "").trim();
        const id = raw ? ownerFor(raw) : defaultOwner;
        row.ownerId = id ? Number(id) : null;
      } else if (defaultOwner) row.ownerId = Number(defaultOwner);
      if (buCol >= 0) {
        const raw = String(r[buCol]?.v ?? "").trim();
        const id = raw ? buFor(raw) : defaultBu;
        row.buId = id && id !== "-1" ? Number(id) : null;
      } else if (defaultBu) row.buId = Number(defaultBu);
      if (renewalCol >= 0) {
        const v = r[renewalCol]?.v;
        row.renewal = v == null || String(v).trim() === "" ? null : String(v);
      }
      if (parentCol >= 0) { const v = String(r[parentCol]?.v ?? "").trim(); row.parentName = v || null; }
      if (segCol >= 0) { const v = String(r[segCol]?.v ?? "").trim(); row.childSegment = v || null; }
      map.forEach((t, i) => {
        if (t.startsWith("m:")) row.metrics[t.slice(2)] = { v: r[i]?.v ?? null, w: r[i]?.w };
      });
      return row;
    });
  }

  const unmatchedOwners = ownerVals.filter((v) => !ownerFor(v));
  const unmatchedBus = buVals.filter((v) => !buFor(v) || buFor(v) === "-1");

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="h2 mb-2">1 · Choose a file</h2>
        <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => onFile(e.target.files?.[0])} className="text-sm" />
        {parseErr && <p className="mt-2 text-sm text-rose-600">{parseErr}</p>}
        {wb && wb.SheetNames.length > 1 && (
          <div className="mt-3 flex items-center gap-2 text-sm">Sheet:
            <select className="input w-56" value={sheet} onChange={(e) => loadSheet(wb, e.target.value)}>{wb.SheetNames.map((s) => <option key={s}>{s}</option>)}</select>
          </div>
        )}
        {fileName && <p className="muted mt-2">{fileName}: {rows.length} data row(s), {headers.length} column(s).</p>}
      </div>

      {headers.length > 0 && (
        <div className="card">
          <h2 className="h2 mb-1">2 · Map columns</h2>
          <p className="muted mb-3">Columns are auto-matched by name. Unmapped columns are ignored, or turn one into a new custom metric.</p>
          <table className="table">
            <thead><tr><th>Spreadsheet column</th><th>Sample values</th><th className="w-80">Maps to</th></tr></thead>
            <tbody>
              {headers.map((h, i) => (
                <tr key={i}>
                  <td className="font-medium">{h}</td>
                  <td className="max-w-xs truncate text-xs text-slate-500">{rows.slice(0, 3).map((r) => r[i]?.w ?? String(r[i]?.v ?? "")).join(" · ")}</td>
                  <td>
                    <div className="flex gap-2">
                      <select className="input" value={map[i]} onChange={(e) => setMap(map.map((m, j) => (j === i ? (e.target.value as Target) : m)))}>
                        <option value="">— Ignore —</option>
                        <optgroup label="Account fields">
                          <option value="name" disabled={nameCol >= 0 && nameCol !== i}>Account Name</option>
                          <option value="owner" disabled={ownerCol >= 0 && ownerCol !== i}>Account Owner</option>
                          <option value="bu" disabled={buCol >= 0 && buCol !== i}>Internal Business Unit</option>
                          <option value="renewal" disabled={renewalCol >= 0 && renewalCol !== i}>Renewal Date</option>
                        </optgroup>
                        <optgroup label="Customer account hierarchy">
                          <option value="parent" disabled={parentCol >= 0 && parentCol !== i}>Parent Account Name</option>
                          <option value="segment" disabled={segCol >= 0 && segCol !== i}>Child Segment Label</option>
                        </optgroup>
                        <optgroup label="Metrics">
                          {metrics.map((m) => <option key={m.id} value={`m:${m.id}`} disabled={col(`m:${m.id}`) >= 0 && col(`m:${m.id}`) !== i}>{m.name} · {FORMAT_LABEL[m.format]}</option>)}
                        </optgroup>
                      </select>
                      {!map[i] && <button type="button" className="btn-secondary whitespace-nowrap" onClick={() => { setCreating(i); setCreateErr(""); }}>+ New metric</button>}
                    </div>
                    {creating === i && (
                      <form className="mt-3 rounded-md border border-indigo-200 bg-indigo-50/50 p-3" onSubmit={async (e) => {
                        e.preventDefault();
                        const r = await createMetricAction(null, new FormData(e.currentTarget));
                        if (r?.error) { setCreateErr(r.error); return; }
                        if (r && "metric" in r && r.metric) {
                          const nm = r.metric as Metric;
                          setMetrics((ms) => [...ms, { id: nm.id, name: nm.name, format: nm.format }]);
                          setMap((mp) => mp.map((m, j) => (j === i ? (`m:${nm.id}` as Target) : m)));
                          setCreating(null);
                        }
                      }}>
                        <MetricFields d={guessMetric(h, rows.map((r) => r[i] ?? { v: null }))} />
                        {createErr && <p className="mt-2 text-sm text-rose-600">{createErr}</p>}
                        <div className="mt-2 flex gap-2"><button className="btn-primary">Create &amp; map</button><button type="button" className="btn-ghost" onClick={() => setCreating(null)}>Cancel</button></div>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold">Account Owner {ownerCol < 0 ? "(no column mapped: apply to all rows)" : "values → users"}</h3>
              {ownerCol < 0 ? (
                <select className="input" value={defaultOwner} onChange={(e) => setDefaultOwner(e.target.value)}>
                  <option value="">Leave unchanged / unassigned</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              ) : (
                <div className="max-h-64 space-y-1 overflow-y-auto">
                  {ownerVals.map((v) => (
                    <div key={v} className="flex items-center gap-2 text-sm">
                      <span className="w-48 truncate" title={v}>{v}</span>
                      <select className={`input ${!ownerFor(v) ? "border-amber-400" : ""}`} value={ownerFor(v)} onChange={(e) => setOwnerMap({ ...ownerMap, [v]: e.target.value })}>
                        <option value="">Unassigned</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                      </select>
                    </div>
                  ))}
                  {unmatchedOwners.length > 0 && <p className="text-xs text-amber-700">{unmatchedOwners.length} owner value(s) not matched to an active user.</p>}
                </div>
              )}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Internal Business Unit {buCol < 0 ? "(no column mapped: apply to all rows)" : "values → units"}</h3>
              {buCol < 0 ? (
                <select className="input" value={defaultBu} onChange={(e) => setDefaultBu(e.target.value)}>
                  <option value="">Leave unchanged / none</option>{bus.filter((b) => b.id > 0).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              ) : (
                <div className="max-h-64 space-y-1 overflow-y-auto">
                  {buVals.map((v) => (
                    <div key={v} className="flex items-center gap-2 text-sm">
                      <span className="w-40 truncate" title={v}>{v}</span>
                      <select className={`input ${!buFor(v) ? "border-amber-400" : ""}`} value={buFor(v) === "-1" ? "" : buFor(v)} onChange={(e) => setBuMap({ ...buMap, [v]: e.target.value })}>
                        <option value="">None</option>{bus.filter((b) => b.id > 0).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                      {!buFor(v) && <button type="button" className="text-xs text-indigo-600 hover:underline whitespace-nowrap" onClick={() => createBu(v)}>create unit</button>}
                      {buFor(v) === "-1" && <span className="text-xs text-slate-400">created, refreshing…</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={blankClears} onChange={(e) => setBlankClears(e.target.checked)} /> Blank cells clear existing values (default: blanks are ignored)</label>
        </div>
      )}

      {headers.length > 0 && (
        <div className="card">
          <h2 className="h2 mb-2">3 · Import</h2>
          <p className="muted mb-3">Accounts are matched by name (case-insensitive): existing ones are updated, new ones created. Scores recalculate automatically.
            {parentCol >= 0 && " Rows with a Parent Account Name become Child accounts of that parent (it may be another row in this file); a new child with no owner inherits the parent's CSM."}</p>
          {nameCol < 0 && <p className="mb-2 text-sm text-rose-600">Map a column to Account Name to continue.</p>}
          <button className="btn-primary" disabled={nameCol < 0 || pending || rows.length === 0} onClick={() => start(async () => {
            const r = await importAccountsAction({ fileName, rows: build(), blankClears });
            setResult(r);
            router.refresh();
          })}>{pending ? "Importing…" : `Import ${rows.length} row(s)`}</button>
          {result?.error && <p className="mt-3 text-sm text-rose-600">{result.error}</p>}
          {result && !result.error && (
            <div className="mt-4 rounded-md bg-emerald-50 p-4 text-sm">
              <p className="font-medium text-emerald-800">Import complete: {result.created} created · {result.updated} updated · {result.unchanged} unchanged · {result.errors?.length ?? 0} issue(s)</p>
              {result.errors && result.errors.length > 0 && (
                <ul className="mt-2 max-h-56 list-disc overflow-y-auto pl-5 text-xs text-amber-800">{result.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
