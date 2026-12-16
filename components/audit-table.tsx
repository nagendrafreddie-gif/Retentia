import { fmtDate, Pill, Empty } from "./ui";

export interface AuditRow {
  id: number; scope: string; tenant_name?: string | null; account_name?: string | null; account_id?: number | null;
  actor_email: string; via_impersonation: number; action: string; details: string; created_at: string;
}

function prettyDetails(d: string) {
  if (!d) return "";
  try {
    const o = JSON.parse(d);
    if (typeof o !== "object" || o === null) return String(o);
    return Object.entries(o).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`).join(" · ");
  } catch {
    return d;
  }
}

export function AuditTable({ rows, showTenant = false, showAccount = true }: { rows: AuditRow[]; showTenant?: boolean; showAccount?: boolean }) {
  if (rows.length === 0) return <Empty>No audit events yet.</Empty>;
  return (
    <div className="card overflow-x-auto p-0">
      <table className="table">
        <thead>
          <tr><th>When</th><th>Actor</th>{showTenant && <th>Company</th>}{showAccount && <th>Account</th>}<th>Action</th><th>Details</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap text-xs">{fmtDate(r.created_at)}</td>
              <td className="text-xs">{r.actor_email}{r.via_impersonation ? <div><Pill tone="amber">Super Admin (inspecting)</Pill></div> : null}</td>
              {showTenant && <td className="text-xs">{r.tenant_name ?? "Platform"}</td>}
              {showAccount && <td className="text-xs">{r.account_id ? <a className="link" href={`/w/accounts/${r.account_id}`}>{r.account_name ?? `#${r.account_id}`}</a> : "—"}</td>}
              <td><code className="text-xs">{r.action}</code></td>
              <td className="max-w-xl break-words text-xs text-slate-600">{prettyDetails(r.details)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
