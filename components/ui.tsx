import type { Status } from "@/lib/types";
import { statusLabel } from "@/lib/status";
import { APP_TIME_ZONE } from "@/lib/dates";

export function StatusBadge({ status, score }: { status: Status | null; score?: number | null }) {
  const cls =
    status === "green" ? "bg-emerald-100 text-emerald-800 ring-emerald-600/20"
    : status === "yellow" ? "bg-amber-100 text-amber-700 ring-amber-200"
    : status === "red" ? "bg-rose-100 text-rose-800 ring-rose-600/20"
    : "bg-slate-100 text-slate-600 ring-slate-500/20";
  const label = statusLabel(status);
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${status === "green" ? "bg-emerald-500" : status === "yellow" ? "bg-amber-600" : status === "red" ? "bg-rose-500" : "bg-slate-400"}`} />
      {label}
      {score != null && <span className="font-mono">· {Math.round(score)}</span>}
    </span>
  );
}

export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "indigo" | "rose" | "emerald" | "amber" }) {
  const map = {
    slate: "bg-slate-100 text-slate-700",
    indigo: "bg-indigo-50 text-indigo-700",
    rose: "bg-rose-50 text-rose-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  } as const;
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ${map[tone]}`}>{children}</span>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="h1">{title}</h1>
        {subtitle && <p className="muted mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</div>;
}

export function fmtDate(s: string | null | undefined) {
  if (!s) return "—";
  const d = new Date(s.includes("T") || s.length <= 10 ? s : s.replace(" ", "T") + "Z");
  if (isNaN(d.getTime())) return s;
  return s.length <= 10 ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
    : d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: APP_TIME_ZONE }); // times in India time, wherever the server runs
}
