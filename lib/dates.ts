// Shared (client + server) calendar-date rules (H5 and the IST renewal-date fix).
//
// A renewal date is a calendar date ("31 March 2027"), not a moment in time. It is stored as the text
// YYYY-MM-DD and is never passed through a JavaScript Date in local time: in India (UTC+5:30) local
// midnight is 18:30 the previous day in UTC, which is how dates used to be saved a day early.
// "Today" is the calendar date in the company's time zone, so days-to-renewal ticks over at midnight IST.

/** Time zone that decides what "today" is. All current customers are in India. */
export const APP_TIME_ZONE = "Asia/Kolkata";

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Today's calendar date (YYYY-MM-DD) in the given time zone. */
export function todayIn(timeZone: string = APP_TIME_ZONE, now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

const toUtc = (iso: string) => { const m = ISO.exec(iso)!; return Date.UTC(+m[1], +m[2] - 1, +m[3]); };
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Calendar arithmetic on YYYY-MM-DD dates (no time zone involved). */
export function addDays(iso: string, days: number): string {
  return fromUtc(toUtc(iso) + days * 864e5);
}
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((toUtc(toIso) - toUtc(fromIso)) / 864e5);
}

function validYmd(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null; // e.g. 30 February
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Excel stores dates as a day count from 1899-12-30 (the 1900 leap-year bug is built into that base). */
export function excelSerialToIso(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 1 || serial > 2958465) return null;
  return fromUtc(Date.UTC(1899, 11, 30) + Math.floor(serial) * 864e5);
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export type DateOrder = "dmy" | "mdy";
export type DateParse = { date: string } | { error: string; ambiguous?: boolean };

/**
 * Reads a date typed into a form or a spreadsheet as a calendar date.
 * - 2027-03-31 (optionally followed by a time, which is ignored: the date is taken as written)
 * - 31-Mar-2027, 31 March 2027, March 31, 2027, Wed Mar 31 2027 …
 * - 31/03/2027 and 03/31/2027 are clear (no month 31). 03/04/2027 could be 3 April or 4 March: it is
 *   read with the day/month order the person chose for the file, or refused as ambiguous if none.
 * Impossible dates (30 February) and two-digit years are refused.
 */
export function parseCalendarDate(input: unknown, order?: DateOrder): DateParse {
  const s = String(input ?? "").trim();
  if (!s) return { error: "empty date" };
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(s);
  if (m) {
    const v = validYmd(+m[1], +m[2], +m[3]);
    return v ? { date: v } : { error: `"${s}" is not a real date` };
  }
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(s);
  if (m) {
    if (m[3].length !== 4) return { error: `"${s}": use a four-digit year` };
    const a = +m[1], b = +m[2], y = +m[3];
    let day: number, month: number;
    if (a > 12 && b <= 12) { day = a; month = b; }
    else if (b > 12 && a <= 12) { day = b; month = a; }
    else if (a === b) { day = a; month = b; }
    else if (order === "dmy") { day = a; month = b; }
    else if (order === "mdy") { day = b; month = a; }
    else return { error: `"${s}" is ambiguous (day/month or month/day): choose the date order in the import preview`, ambiguous: true };
    const v = validYmd(y, month, day);
    return v ? { date: v } : { error: `"${s}" is not a real date` };
  }
  // month written as a word: find month, day and four-digit year; ignore weekday, time and zone text
  const lower = s.toLowerCase().replace(/\b\d{1,2}:\d{2}(:\d{2})?\b.*$/, "").replace(/,/g, " ");
  const mi = MONTHS.findIndex((mo) => new RegExp(`\\b${mo}[a-z]*\\.?(?![a-z])`).test(lower));
  if (mi >= 0) {
    const nums = lower.match(/\b\d{1,4}(?:st|nd|rd|th)?\b/g)?.map((x) => x.replace(/\D/g, "")) ?? [];
    const year = nums.find((x) => x.length === 4);
    const day = nums.find((x) => x.length <= 2);
    if (!year) return { error: `"${s}": use a four-digit year` };
    if (!day || nums.length !== 2) return { error: `"${s}" is not a date this app can read` };
    const v = validYmd(+year, mi + 1, +day);
    return v ? { date: v } : { error: `"${s}" is not a real date` };
  }
  return { error: `"${s}" is not a date this app can read (use YYYY-MM-DD, DD/MM/YYYY or 31-Mar-2027)` };
}

/** True when a typed date only makes sense once a day/month order is chosen. */
export function isAmbiguousDate(input: unknown): boolean {
  const r = parseCalendarDate(input);
  return "ambiguous" in r && !!r.ambiguous;
}
