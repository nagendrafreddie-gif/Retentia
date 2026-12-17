import Link from "next/link";
import { AlertActions } from "./alert-actions";
import { Pill, fmtDate } from "./ui";
import { categoryLabel } from "@/lib/categories";
import { ALERT_STATUS_LABEL, KIND_LABEL, SEVERITY_LABEL, ageDays, type AlertSeverity, type AlertStatus } from "@/lib/alert-shared";
import type { AlertRow } from "@/lib/alerts";

export function SeverityPill({ s }: { s: AlertSeverity }) {
  return <Pill tone={s === "red" ? "rose" : s === "yellow" ? "amber" : "slate"}>{SEVERITY_LABEL[s]}</Pill>;
}

export function AlertStatusPill({ s }: { s: AlertStatus }) {
  return <Pill tone={s === "open" ? "rose" : s === "acknowledged" ? "indigo" : s === "suppressed" ? "slate" : "emerald"}>{ALERT_STATUS_LABEL[s]}</Pill>;
}

const age = (d: number) => (d === 0 ? "today" : `${d} d`);

/** What happened to the alert so far, in one or two short lines. */
function History({ a }: { a: AlertRow }) {
  return (
    <div className="space-y-0.5 text-[11px] text-slate-500">
      <div>Opened {fmtDate(a.opened_at)}</div>
      {a.acknowledged_at && <div>Acknowledged by {a.acknowledged_name ?? "—"}</div>}
      {a.status === "suppressed" && <div>Suppressed by {a.suppressed_name ?? "—"} · {a.suppression_reason}{a.suppressed_until ? ` · until ${fmtDate(a.suppressed_until)}` : " · until it clears"}{a.suppression_notes ? <div className="italic">“{a.suppression_notes}”</div> : null}</div>}
      {a.status === "resolved" && <div>{a.auto_closed ? "Closed automatically" : `Resolved by ${a.resolved_name ?? "—"}`} {fmtDate(a.resolved_at)} · {a.resolution_type}{a.resolution_notes ? <div className="italic">“{a.resolution_notes}”</div> : null}</div>}
    </div>
  );
}

export function AlertsTable({ rows, showAccount = true }: { rows: AlertRow[]; showAccount?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <thead><tr>{showAccount && <th>Account</th>}<th>Severity</th><th>Alert</th><th>Recommended action</th>{showAccount && <th>Owner</th>}<th>Age</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} data-alert-id={a.id}>
              {showAccount && <td className="font-medium"><Link className="link" href={`/w/accounts/${a.account_id}`}>{a.account_name}</Link>{a.bu_name && <div className="text-xs font-normal text-slate-400">{a.bu_name}</div>}</td>}
              <td><SeverityPill s={a.severity} /></td>
              <td className="max-w-xs">
                <div className="text-sm font-medium">{a.rule_name}</div>
                <div className="text-xs text-slate-500">{a.kind === "score_drop" ? a.trigger_summary : `IF ${a.trigger_summary}`}</div>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {a.kind === "score_drop" ? <Pill tone="indigo">{KIND_LABEL.score_drop}</Pill> : <Pill>{categoryLabel(a.category)}</Pill>}
                </div>
              </td>
              <td className="max-w-xs text-xs text-indigo-700">{a.recommendation || <span className="text-slate-400">—</span>}</td>
              {showAccount && <td className="whitespace-nowrap text-xs">{a.owner_name ?? "Unassigned"}</td>}
              <td className="whitespace-nowrap text-xs tabular-nums">{age(ageDays(a.opened_at))}</td>
              <td><AlertStatusPill s={a.status} /><History a={a} /></td>
              <td><AlertActions key={`${a.id}-${a.status}`} id={a.id} status={a.status} compact /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
