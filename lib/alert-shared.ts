// Shared (client + server): alert workflow vocabulary.

export type AlertStatus = "open" | "acknowledged" | "resolved" | "suppressed";
export type AlertSeverity = "red" | "yellow" | "info";
export type AlertKind = "rule" | "score_drop";

export interface Alert {
  id: number; tenant_id: number; account_id: number; rule_id: number | null; rule_name: string;
  kind: AlertKind; severity: AlertSeverity; status: AlertStatus; trigger_summary: string; recommendation: string;
  category: string | null; opened_at: string;
  acknowledged_at: string | null; acknowledged_by: number | null;
  resolved_at: string | null; resolved_by: number | null; resolution_type: string | null; resolution_notes: string | null;
  suppressed_at: string | null; suppressed_by: number | null; suppression_reason: string | null; suppression_notes: string | null;
  suppressed_until: string | null; auto_closed: number; updated_at: string;
}

export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = { open: "Open", acknowledged: "Acknowledged", resolved: "Resolved", suppressed: "Suppressed" };
/** "yellow" is shown as Amber everywhere, like account status */
export const SEVERITY_LABEL: Record<AlertSeverity, string> = { red: "Red", yellow: "Amber", info: "Info" };
export const KIND_LABEL: Record<AlertKind, string> = { rule: "Rule", score_drop: "Score drop" };
/** open + acknowledged: somebody still has to act */
export const ACTIVE_STATUSES: AlertStatus[] = ["open", "acknowledged"];

/** Closing an alert needs one of these, plus notes. */
export const RESOLUTION_TYPES = ["Recovered", "Customer churned", "False positive", "Data corrected", "Other"] as const;
/** Written by the system when the rule stops firing (never offered to people). */
export const AUTO_RESOLUTION = "Cleared automatically";
/** Suppressing an alert needs one of these, plus notes; an end date is optional. */
export const SUPPRESS_REASONS = ["Known issue", "Planned change", "Data delay", "Not relevant", "Other"] as const;
/** Longest notes on resolve / suppress. */
export const ALERT_NOTES_MAX = 2000;
/** Furthest a suppression may run. */
export const SUPPRESS_MAX_DAYS = 365;

/** severity filter value (amber accepted for yellow) -> stored value */
export function severityFromParam(p: string | null | undefined): AlertSeverity | null {
  const v = (p ?? "").toLowerCase();
  if (v === "amber" || v === "yellow") return "yellow";
  return v === "red" || v === "info" ? v : null;
}

/** whole days since a stored UTC timestamp ("YYYY-MM-DD HH:MM:SS") */
export function ageDays(ts: string, now = Date.now()): number {
  const t = Date.parse(ts.includes("T") ? ts : ts.replace(" ", "T") + "Z");
  return Number.isFinite(t) ? Math.max(0, Math.floor((now - t) / 864e5)) : 0;
}
