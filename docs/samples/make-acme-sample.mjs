// Writes docs/samples/acme-cloud-corp-accounts.xlsx: the fictional onboarding file used in the
// Platform Admin Manual walkthrough. Columns match the starter metric registry of a new company.
// Usage (from the retentia folder): node docs/samples/make-acme-sample.mjs
import * as XLSX from "@e965/xlsx";
import fs from "node:fs";
import path from "node:path";

const day = (n) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + n); return d; };
const rows = [
  // name, owner, unit, renewal in days, adoption, NPS, escalations, sentiment, sponsor
  ["Bluefin Logistics", "marcus.webb@acmecloud.demo", "Enterprise", 45, 0.31, -12, 3, "At-Risk", "No"],
  ["Granite Peak Bank", "marcus.webb@acmecloud.demo", "Enterprise", 240, 0.78, 46, 0, "Advocate", "Yes"],
  ["Lumen Edu Group", "aisha.patel@acmecloud.demo", "Mid-Market", 70, 0.44, 8, 1, "Neutral", "Yes"],
  ["Redwood Clinics", "aisha.patel@acmecloud.demo", "Mid-Market", 30, 0.36, -25, 2, "Detractor", "No"],
  ["Tidewater Energy", "marcus.webb@acmecloud.demo", "Enterprise", 150, 0.62, 21, 1, "Positive", "Yes"],
  ["Polaris Media", "aisha.patel@acmecloud.demo", "Mid-Market", 320, 0.85, 58, 0, "Advocate", "Yes"],
];
const header = ["Account Name", "Account Owner", "Business Unit", "Renewal Date", "Adoption", "Days to Renewal", "NPS", "Open Escalations", "Customer Sentiment", "Executive Sponsor Engaged"];
const aoa = [header, ...rows.map(([n, o, u, d, a, nps, e, s, sp]) => [n, o, u, day(d), a, d, nps, e, s, sp])];
const ws = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true });
for (let r = 2; r <= rows.length + 1; r++) { ws[`D${r}`].z = "yyyy-mm-dd"; ws[`E${r}`].z = "0%"; }
ws["!cols"] = header.map((h) => ({ wch: Math.max(14, h.length + 2) }));
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, "Accounts");
const out = path.join(process.cwd(), "docs", "samples", "acme-cloud-corp-accounts.xlsx");
fs.writeFileSync(out, XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
console.log("Wrote", out);
