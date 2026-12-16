import type { Status } from "./types";

/**
 * Display names for the health statuses. The database keeps the original enum
 * ('green' | 'yellow' | 'red', thresholds unchanged) so existing rules, flags and records keep
 * working; only the label shown to people is "Amber".
 */
export const STATUS_LABEL: Record<Status, string> = { green: "Green", yellow: "Amber", red: "Red" };

export function statusLabel(s: string | null | undefined, empty = "Not scored"): string {
  if (!s) return empty;
  return STATUS_LABEL[s as Status] ?? s[0].toUpperCase() + s.slice(1);
}

/** URL/filter value -> stored enum. Accepts "amber" (new) and "yellow" (old bookmarks). */
export function statusFromParam(p: string | null | undefined): Status | "unscored" | null {
  const v = (p ?? "").toLowerCase();
  if (v === "amber" || v === "yellow") return "yellow";
  if (v === "green" || v === "red" || v === "unscored") return v;
  return null;
}

/** stored enum -> URL value */
export function statusParam(s: Status): string {
  return s === "yellow" ? "amber" : s;
}

export function flagLabel(f: "none" | "yellow" | "red"): string {
  return f === "none" ? "No flag" : `Flag ${STATUS_LABEL[f]}`;
}
