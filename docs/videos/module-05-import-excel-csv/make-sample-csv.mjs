// Writes sample-data/acme-historical-accounts-import.csv: Acme Cloud Corp's customer spreadsheet (made-up sample data),
// laid out exactly like Retentia's own import template (Import Excel / CSV > Download .xlsx Template), plus one free-text
// column (CSM Notes) that the importer ignores.
//
// One row per account, as the importer expects (accounts are matched by name). Each row carries today's values (the
// metrics the health rules read) and the account's history as columns: revenue a year ago, adoption six months ago,
// renewals completed and years as a customer. Retentia has no "snapshot date" import: it keeps one current value per
// metric, and records score history itself from the moment accounts are scored.
//
// 7 rows are Acme's existing accounts with their current values unchanged (the import adds ARR and history to them);
// 8 rows are new customers, including a Parent account with two Child accounts (Germany, United Kingdom) whose owner
// is left blank so they inherit the Parent's CSM.
// "Days to Renewal" is counted from TODAY (default: the day this runs), the same count the app suggests.
// Usage (from retentia/): node docs/videos/module-05-import-excel-csv/make-sample-csv.mjs   [env TODAY=2026-12-14]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TODAY = process.env.TODAY || new Date().toISOString().slice(0, 10);
const days = (iso) => Math.ceil((Date.UTC(...iso.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0))) - Date.UTC(...TODAY.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0)))) / 864e5);

const HEAD = ["Account Name", "Account Owner", "Business Unit", "Renewal Date", "Parent Account Name", "Child Segment Label",
  "Adoption", "Days to Renewal", "NPS", "Open Escalations", "Customer Sentiment", "Executive Sponsor Engaged",
  "ARR", "Revenue 12 Months Ago", "Adoption 6 Months Ago", "Renewals Completed", "Years as Customer", "CSM Notes"];

const M = "marcus.webb@acmecloud.demo", A = "aisha.patel@acmecloud.demo", R = "reb.dol@acmecloud.demo";
// name, owner, unit, renewal, parent, segment, adoption, nps, escalations, sentiment, exec sponsor, ARR, revenue 12m ago, adoption 6m ago, renewals done, years, notes
const ROWS = [
  ["Northwind Retail Group", M, "Enterprise", "2027-06-30", "", "", 74, 32, 0, "Positive", "Yes", 1250000, 1100000, 68, 3, 4, "Group contract covers all regions"],
  ["Northwind Retail Germany", "", "Enterprise", "2027-02-28", "Northwind Retail Group", "Germany", 46, 5, 1, "Neutral", "Yes", 420000, 460000, 63, 2, 3, "Usage down since the summer reorg"],
  ["Northwind Retail UK", "", "Enterprise", "2027-06-30", "Northwind Retail Group", "United Kingdom", 66, 18, 1, "Positive", "No", 380000, 340000, 58, 2, 3, "New sponsor needed after exec change"],
  ["Harborview Hotels", M, "Enterprise", "2027-01-20", "", "", 38, -8, 1, "At-Risk", "Yes", 620000, 720000, 61, 4, 5, "Budget review in January"],
  ["Summit Freight", R, "Small-Medium", "2027-03-15", "", "", 52, 12, 2, "Neutral", "Yes", 145000, 120000, 49, 1, 2, "Two open support escalations"],
  ["Cobalt Health Partners", A, "Mid-Market", "2027-09-30", "", "", 36, 15, 0, "Neutral", "Yes", 260000, 275000, 52, 2, 3, "Onboarding second clinic group"],
  ["Orchard Foods", R, "Small-Medium", "2027-04-30", "", "", 81, 44, 0, "Advocate", "Yes", 95000, 70000, 72, 1, 2, "Happy to be a reference"],
  ["Vantage Insurance", M, "Enterprise", "2027-03-05", "", "", 63, 27, 0, "Positive", "Yes", 540000, 495000, 57, 3, 4, "Renewal kickoff scheduled"],
  // Acme's existing accounts: current values as they are today; ARR and history columns are new
  ["Bluefin Logistics", M, "Enterprise", "2027-01-26", "", "", 31, -12, 3, "At-Risk", "No", 480000, 520000, 47, 3, 4, ""],
  ["Granite Peak Bank", M, "Enterprise", "2027-08-09", "", "", 78, 46, 0, "Advocate", "Yes", 890000, 800000, 74, 4, 5, ""],
  ["Lumen Edu Group", A, "Mid-Market", "2027-02-20", "", "", 44, 8, 1, "Neutral", "Yes", 210000, 230000, 58, 2, 3, ""],
  ["Redwood Clinics", A, "Mid-Market", "2027-01-11", "", "", 36, -25, 2, "Detractor", "No", 330000, 360000, 52, 3, 4, ""],
  ["Tidewater Energy", M, "Enterprise", "2027-05-11", "", "", 62, 21, 1, "Positive", "Yes", 720000, 650000, 60, 3, 4, ""],
  ["Polaris Media", A, "Mid-Market", "2027-10-28", "", "", 85, 58, 0, "Advocate", "Yes", 175000, 150000, 80, 2, 3, ""],
  ["Media Scale", R, "Small-Medium", "2028-12-14", "", "", 0, 100, 0, "Advocate", "Yes", 60000, "", "", 0, 0, "First year: no history yet"],
];

const q = (v) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const lines = [HEAD.join(",")];
for (const [name, owner, bu, renewal, parent, seg, adoption, nps, esc, sent, exec, arr, rev12, adopt6, renewals, years, notes] of ROWS)
  lines.push([name, owner, bu, renewal, parent, seg, adoption, days(renewal), nps, esc, sent, exec, arr, rev12, adopt6, renewals, years, notes].map(q).join(","));
const out = path.join(HERE, "sample-data", "acme-historical-accounts-import.csv");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, lines.join("\r\n") + "\r\n");
console.log(`Wrote ${out} (${ROWS.length} rows, ${HEAD.length} columns, days counted from ${TODAY})`);
