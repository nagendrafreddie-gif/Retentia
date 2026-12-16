/** Shared by client and server. */

/** Metric that holds the "Days to Renewal" number (matched by name, any tenant). */
export const DAYS_TO_RENEWAL_RE = /^\s*days?\s*(to|until|till)\s*renewal\s*$/i;

/**
 * Calendar days from today (the viewer's local date) to a YYYY-MM-DD renewal date:
 * Math.ceil((renewalDate - today) / (1000 * 60 * 60 * 24)). Negative once the date has passed.
 */
export function daysUntil(isoDate: string | null | undefined, now: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate ?? "").trim());
  if (!m) return null;
  const target = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}
