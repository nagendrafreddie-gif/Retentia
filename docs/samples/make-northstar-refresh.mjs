// Prepares the fictional "Northstar Cloud" demo tenant for the Customer User Guide screenshots.
//   1. Writes two weekly-refresh workbooks in docs/samples/ (same columns as demo-accounts-upload.xlsx):
//        northstar-weekly-refresh-with-errors.xlsx  deliberate mistakes, to show validation
//        northstar-weekly-refresh.xlsx              the corrected file (Copperleaf drops, Quantica recovers)
//   2. With --backdate: moves Northstar's existing score history and metric timestamps back to
//      2026-11-28 (two sentiment values to 2026-11-04, so they show as stale), giving the weekly
//      digest a baseline. Back up data/retentia.db first.
// Usage (from the retentia folder): node docs/samples/make-northstar-refresh.mjs [--backdate]
import * as XLSX from "@e965/xlsx";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "docs", "samples");
const header = ["Account Name", "Account Owner", "Business Unit", "Renewal Date", "ARR", "Product Adoption", "Client Attrition Risk", "Executive Sponsor Sentiment", "Days to Renewal", "Open Escalations"];
const J = "jordan.lee@northstar.demo", S = "sofia.martinez@northstar.demo";
// name, owner, unit, renewal, ARR, adoption, attrition, sentiment ("" = leave as is), days, escalations
const base = [
  ["Vertex Freight Systems", J, "Enterprise", "2027-02-06", 420000, 0.34, 0.22, "Concerned", 58, 3],
  ["Halcyon Health Partners", J, "Enterprise", "2027-07-08", 310000, 0.71, 0.06, "", 210, 0],
  ["Quantica Labs", S, "Mid-Market", "2027-02-23", 96000, 0.58, 0.12, "Neutral", 75, 1],
  ["Brightline Retail Group", S, "Enterprise", "2027-01-19", 265000, 0.38, 0.18, "Detractor", 40, 2],
  ["Nimbus Payroll", S, "Mid-Market", "2027-10-06", 54000, 0.82, 0.03, "Supportive", 300, 0],
  ["Copperleaf Insurance", J, "Enterprise", "2027-04-09", 188000, 0.38, 0.13, "Concerned", 118, 2],
  ["Orchid Biosciences", J, "Mid-Market", "2027-05-19", 72000, 0.36, 0.11, "", 160, 0],
  ["Summit Field Services", S, "Mid-Market", "2027-01-04", 130000, 0.64, 0.07, "Champion", 25, 0],
  ["Kestrel Analytics", J, "Enterprise", "2027-01-31", 340000, 0.31, 0.19, "Concerned", 52, 2],
  ["Polaris Dental Group", S, "Mid-Market", "2027-04-29", 88000, 0.74, 0.05, "Champion", 140, 0],
  ["Redwood Fintech", J, "Enterprise", "2027-03-15", 205000, 0.48, 0.13, "Neutral", 95, 1],
  ["Lumen Logistics", S, "Mid-Market", "2027-01-12", 61000, 0.44, 0.16, "Detractor", 33, 1],
];

function write(file, rows) {
  const aoa = [header, ...rows.map((r) => r.map((v, i) => (i === 3 && /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(v + "T00:00:00Z") : v)))];
  const ws = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true });
  for (let r = 2; r <= rows.length + 1; r++) {
    if (ws[`D${r}`]?.t === "d") ws[`D${r}`].z = "yyyy-mm-dd";
    if (typeof ws[`E${r}`]?.v === "number") ws[`E${r}`].z = '"$"#,##0';
    for (const c of ["F", "G"]) if (typeof ws[`${c}${r}`]?.v === "number") ws[`${c}${r}`].z = "0%";
  }
  ws["!cols"] = header.map((h) => ({ wch: Math.max(14, h.length + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Accounts");
  fs.writeFileSync(path.join(OUT, file), XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
  console.log("Wrote", path.join(OUT, file));
}

// The "with errors" file carries LAST week's values (so valid cells change nothing) plus mistakes.
const lastWeek = base.map((r) => [...r]);
const fix = (name, f) => f(lastWeek.find((r) => r[0] === name));
fix("Quantica Labs", (r) => { r[5] = "N/A"; });                     // not a number
fix("Copperleaf Insurance", (r) => { r[5] = 0.57; r[6] = 0.09; r[7] = "Supportive"; r[9] = 1; });
fix("Nimbus Payroll", (r) => { r[7] = "Happy"; });                  // not an allowed picklist option
fix("Summit Field Services", (r) => { r[3] = "TBD"; });             // invalid date: whole row skipped
fix("Vertex Freight Systems", (r) => { r[1] = "j.lee@northstar.demo"; r[4] = "420k"; }); // unknown owner + bad currency
lastWeek.push(["", S, "Mid-Market", "2027-06-30", 45000, 0.52, 0.08, "Neutral", 200, 0]); // missing Account Name
write("northstar-weekly-refresh-with-errors.xlsx", lastWeek);
write("northstar-weekly-refresh.xlsx", base);

if (process.argv.includes("--backdate")) {
  const db = new Database(path.join(process.cwd(), "data", "retentia.db"));
  const t = db.prepare("SELECT id FROM tenants WHERE name = 'Northstar Cloud'").get();
  if (!t) throw new Error("Northstar Cloud tenant not found");
  const hist = db.prepare("SELECT COUNT(*) n FROM score_history WHERE tenant_id = ? AND recorded_at > '2026-11-28 09:00:00'").get(t.id).n;
  db.transaction(() => {
    db.prepare("UPDATE score_history SET recorded_at = '2026-11-28 09:00:00' WHERE tenant_id = ?").run(t.id);
    db.prepare("UPDATE metric_values SET updated_at = '2026-11-28 09:00:00' WHERE tenant_id = ?").run(t.id);
    db.prepare(`UPDATE metric_values SET updated_at = '2026-11-04 09:00:00'
      WHERE tenant_id = ? AND metric_id = (SELECT id FROM metrics WHERE tenant_id = ? AND name = 'Executive Sponsor Sentiment')
      AND account_id IN (SELECT id FROM accounts WHERE tenant_id = ? AND name IN ('Halcyon Health Partners', 'Orchid Biosciences'))`).run(t.id, t.id, t.id);
  })();
  console.log(`Backdated Northstar Cloud (tenant ${t.id}): ${hist} history row(s) moved to 2026-11-28.`);
}
