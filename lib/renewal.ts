/** Shared by client and server. */
import { APP_TIME_ZONE, daysBetween, todayIn } from "./dates";

/** Metric that holds the "Days to Renewal" number (matched by name, any tenant). */
export const DAYS_TO_RENEWAL_RE = /^\s*days?\s*(to|until|till)\s*renewal\s*$/i;

/** True for the metric the renewal countdown keeps in step with the Renewal Date (a plain number metric). */
export const isDaysToRenewal = (m: { name: string; format: string }) => m.format === "number" && DAYS_TO_RENEWAL_RE.test(m.name);

/** "in 120 days", "today", "passed 5 days ago" */
export function renewalCountdownText(days: number): string {
  if (days === 0) return "renews today";
  if (days > 0) return `in ${days} day${days === 1 ? "" : "s"}`;
  return `passed ${-days} day${days === -1 ? "" : "s"} ago`;
}

/** Why a Days to Renewal value was not taken as typed. */
export const RENEWAL_DRIVEN_MSG = "Days to Renewal is counted from the account's Renewal Date. Change the Renewal Date to change it.";

/**
 * Calendar days from today to a YYYY-MM-DD renewal date. "Today" is the date in the company's time
 * zone (India), whatever the server's or the browser's clock is set to. Negative once the date has passed.
 */
export function daysUntil(isoDate: string | null | undefined, now: Date = new Date(), timeZone: string = APP_TIME_ZONE): number | null {
  const s = (isoDate ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return daysBetween(todayIn(timeZone, now), s);
}
