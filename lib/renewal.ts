/** Shared by client and server. */
import { APP_TIME_ZONE, daysBetween, todayIn } from "./dates";

/** Metric that holds the "Days to Renewal" number (matched by name, any tenant). */
export const DAYS_TO_RENEWAL_RE = /^\s*days?\s*(to|until|till)\s*renewal\s*$/i;

/**
 * Calendar days from today to a YYYY-MM-DD renewal date. "Today" is the date in the company's time
 * zone (India), whatever the server's or the browser's clock is set to. Negative once the date has passed.
 */
export function daysUntil(isoDate: string | null | undefined, now: Date = new Date(), timeZone: string = APP_TIME_ZONE): number | null {
  const s = (isoDate ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return daysBetween(todayIn(timeZone, now), s);
}
