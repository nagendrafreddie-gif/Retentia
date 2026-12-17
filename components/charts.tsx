/**
 * Dependency-free chart primitives rendered on the server as HTML/SVG, so they print cleanly to PDF.
 * Status colours are reserved for health (always paired with a text label); single-series charts
 * use one indigo hue. Every mark carries a native hover tooltip (title) and every chart offers a
 * table view.
 */
import type { Status } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/status";

export type StatusKey = Status | "none";
export const STATUS_KEYS: StatusKey[] = ["green", "yellow", "red", "none"];
export const STATUS_COLOR: Record<StatusKey, string> = { green: "#10b981", yellow: "#f59e0b", red: "#f43f5e", none: "#cbd5e1" };
export const STATUS_NAME: Record<StatusKey, string> = { ...STATUS_LABEL, none: "Not scored" };
export type StatusCounts = Record<StatusKey, number>;
export const emptyCounts = (): StatusCounts => ({ green: 0, yellow: 0, red: 0, none: 0 });
const SERIES = "#6366f1";
const total = (c: StatusCounts) => STATUS_KEYS.reduce((s, k) => s + c[k], 0);
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

export function Legend({ keys = STATUS_KEYS, counts }: { keys?: StatusKey[]; counts?: StatusCounts }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      {keys.map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: STATUS_COLOR[k] }} aria-hidden="true" />
          {STATUS_NAME[k]}{counts ? <span className="font-semibold text-slate-800">{counts[k]}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="no-print mt-3 text-xs">
      <summary className="cursor-pointer text-slate-500 hover:text-indigo-600">View as table</summary>
      <table className="table mt-2">
        <thead><tr>{head.map((h, i) => <th key={i} className={i ? "text-right" : ""}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? "text-right tabular-nums" : ""}>{c}</td>)}</tr>)}</tbody>
      </table>
    </details>
  );
}

/** Donut of health statuses; centre shows the total. */
export function Donut({ counts, size = 180, centerLabel = "accounts" }: { counts: StatusCounts; size?: number; centerLabel?: string }) {
  const n = total(counts);
  const r = 70, stroke = 26, C = 2 * Math.PI * r;
  const gap = n > 1 ? 2 : 0; // 2px surface gap between segments
  let off = 0;
  const segs = STATUS_KEYS.filter((k) => counts[k] > 0).map((k) => {
    const len = (counts[k] / n) * C;
    const s = { k, len: Math.max(0, len - gap), off };
    off += len;
    return s;
  });
  return (
    <svg viewBox="0 0 180 180" width={size} height={size} role="img" aria-label={`Health distribution: ${STATUS_KEYS.map((k) => `${STATUS_NAME[k]} ${counts[k]}`).join(", ")}`}>
      <circle cx="90" cy="90" r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
      <g transform="rotate(-90 90 90)">
        {segs.map((s) => (
          <circle key={s.k} cx="90" cy="90" r={r} fill="none" stroke={STATUS_COLOR[s.k]} strokeWidth={stroke}
            strokeDasharray={`${s.len} ${C - s.len}`} strokeDashoffset={-s.off}>
            <title>{`${STATUS_NAME[s.k]}: ${counts[s.k]} (${pct(counts[s.k], n)}%)`}</title>
          </circle>
        ))}
      </g>
      <text x="90" y="88" textAnchor="middle" className="fill-slate-900" style={{ fontSize: 30, fontWeight: 600 }}>{n}</text>
      <text x="90" y="110" textAnchor="middle" className="fill-slate-500" style={{ fontSize: 12 }}>{centerLabel}</text>
    </svg>
  );
}

/** One horizontal 100%-stacked bar (e.g. ARR share by status). */
export function ShareBar({ values, format }: { values: StatusCounts; format: (n: number) => string }) {
  const t = total(values);
  return (
    <div>
      <div className="flex h-4 w-full gap-[2px] overflow-hidden rounded">
        {t === 0 ? <div className="h-full w-full bg-slate-100" /> : STATUS_KEYS.filter((k) => values[k] > 0).map((k) => (
          <div key={k} className="h-full first:rounded-l last:rounded-r" style={{ width: `${(values[k] / t) * 100}%`, background: STATUS_COLOR[k] }}
            title={`${STATUS_NAME[k]}: ${format(values[k])} (${pct(values[k], t)}%)`} />
        ))}
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-slate-600">
        {STATUS_KEYS.filter((k) => values[k] > 0).map((k) => (
          <li key={k} className="flex justify-between gap-2"><span>{STATUS_NAME[k]}</span><span className="font-semibold tabular-nums text-slate-800">{format(values[k])} · {pct(values[k], t)}%</span></li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal stacked bars by status, one row per category; bar length = row total relative to the largest row. */
export function StackedRows({ rows, href }: { rows: { key: string; label: string; depth?: number; counts: StatusCounts }[]; href?: (key: string) => string | null }) {
  const max = Math.max(1, ...rows.map((r) => total(r.counts)));
  return (
    <div className="space-y-1.5">
      {rows.map((r) => {
        const t = total(r.counts);
        const link = href?.(r.key);
        const label = <span className="truncate" style={{ paddingLeft: (r.depth ?? 0) * 12 }}>{r.depth ? "└ " : ""}{r.label}</span>;
        return (
          <div key={r.key} className="grid grid-cols-[minmax(0,11rem)_1fr_2.5rem] items-center gap-3 text-xs">
            {link ? <a href={link} className="truncate text-slate-700 hover:text-indigo-600 hover:underline" title={`Open ${r.label} accounts`}>{label}</a> : <span className="truncate text-slate-700">{label}</span>}
            <div className="flex h-4 gap-[2px]" style={{ width: `${(t / max) * 100}%` }}>
              {STATUS_KEYS.filter((k) => r.counts[k] > 0).map((k) => (
                <div key={k} className="h-full first:rounded-l last:rounded-r" style={{ flexGrow: r.counts[k], flexBasis: 0, background: STATUS_COLOR[k] }}
                  title={`${r.label} · ${STATUS_NAME[k]}: ${r.counts[k]} of ${t}`} />
              ))}
            </div>
            <span className="text-right font-semibold tabular-nums text-slate-800">{t}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Vertical stacked columns by status (renewal buckets). */
export function StackedColumns({ cols, height = 170 }: { cols: { label: string; counts: StatusCounts; note?: string }[]; height?: number }) {
  const max = Math.max(1, ...cols.map((c) => total(c.counts)));
  return (
    <div className="flex items-end gap-4" style={{ height: height + 44 }}>
      {cols.map((c) => {
        const t = total(c.counts);
        return (
          <div key={c.label} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-sm font-semibold tabular-nums text-slate-800">{t}</span>
            <div className="flex w-full max-w-[72px] flex-col-reverse gap-[2px]" style={{ height: (t / max) * height }}>
              {STATUS_KEYS.filter((k) => c.counts[k] > 0).map((k) => (
                <div key={k} className="w-full last:rounded-t" style={{ flexGrow: c.counts[k], flexBasis: 0, background: STATUS_COLOR[k] }}
                  title={`${c.label} · ${STATUS_NAME[k]}: ${c.counts[k]}`} />
              ))}
            </div>
            <span className="h-px w-full bg-slate-200" aria-hidden="true" />
            <span className="text-xs font-medium text-slate-600">{c.label}</span>
            {c.note && <span className="-mt-1 text-[11px] text-slate-400">{c.note}</span>}
          </div>
        );
      })}
    </div>
  );
}

/** Single-series horizontal bars (counts), value labelled at the bar end. */
export function Bars({ rows, unit = "" }: { rows: { label: string; value: number; sub?: string; note?: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[minmax(0,12rem)_1fr] items-center gap-3 text-xs">
          <span className="truncate text-slate-700" title={r.sub ? `${r.label} · ${r.sub}` : r.label}>{r.label}</span>
          <div className="flex items-center gap-2">
            <div className="h-3.5 rounded-r" style={{ width: `${(r.value / max) * 85}%`, minWidth: 3, background: SERIES }} title={`${r.label}: ${r.value}${unit}`} />
            <span className="whitespace-nowrap font-semibold tabular-nums text-slate-800">{r.value}{unit}{r.note && <span className="ml-1.5 font-normal text-slate-400">· {r.note}</span>}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Single-series line (e.g. average health score by week). y domain fixed 0–100. */
export function ScoreLine({ points, bands }: { points: { label: string; value: number | null }[]; bands?: { green: number; amber: number } }) {
  const W = 560, H = 160, L = 28, R = 8, T = 10, B = 22;
  const xs = (i: number) => L + (points.length <= 1 ? 0 : (i / (points.length - 1)) * (W - L - R));
  const ys = (v: number) => T + (1 - v / 100) * (H - T - B);
  const pts = points.map((p, i) => (p.value == null ? null : { x: xs(i), y: ys(p.value), ...p }));
  const d = pts.reduce((acc, p, i) => (p ? acc + `${acc && pts[i - 1] ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}` : acc), "");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Average health score by week">
      {[0, 50, 100].map((v) => (
        <g key={v}><line x1={L} x2={W - R} y1={ys(v)} y2={ys(v)} stroke="#e2e8f0" strokeWidth="1" /><text x={L - 6} y={ys(v) + 3} textAnchor="end" className="fill-slate-400" style={{ fontSize: 10 }}>{v}</text></g>
      ))}
      {bands && <>
        <line x1={L} x2={W - R} y1={ys(bands.green)} y2={ys(bands.green)} stroke="#10b981" strokeDasharray="3 4" strokeWidth="1" />
        <line x1={L} x2={W - R} y1={ys(bands.amber)} y2={ys(bands.amber)} stroke="#f59e0b" strokeDasharray="3 4" strokeWidth="1" />
      </>}
      <path d={d} fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => p && (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill={SERIES} stroke="#fff" strokeWidth="2" />
          <circle cx={p.x} cy={p.y} r="12" fill="transparent"><title>{`${p.label}: ${p.value}`}</title></circle>
        </g>
      ))}
      {points.map((p, i) => (points.length - 1 - i) % 2 === 0 && (
        <text key={`l${i}`} x={xs(i)} y={H - 6} textAnchor={i === points.length - 1 ? "end" : i === 0 ? "start" : "middle"} className="fill-slate-500" style={{ fontSize: 10 }}>{p.label}</text>
      ))}
    </svg>
  );
}
