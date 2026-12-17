// Seeds a clean, realistic DEMO tenant for the product video (or a sales demo).
// - Company A "Northstar Cloud": CEO -> VP of Customer Success -> Director -> 2 CSMs (+ a RevOps company admin)
// - Custom metric registry + active IF / AND / OR churn-risk rules (no accounts: those come from the Excel upload)
// - Company B "Helix Robotics" (empty) to demonstrate tenant isolation
// - Writes demo-accounts-upload.xlsx (8 B2B accounts) to the project root
// Idempotent: re-running deletes and recreates both demo tenants. Never touches other tenants.
// Usage: node scripts/seed-demo.mjs
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as XLSX from "@e965/xlsx";

const ROOT = process.cwd();
const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(ROOT, "data", "retentia.db");
const SA_EMAIL = "superadmin@platform.io";
// No built-in passwords: take them from the environment, otherwise generate one-time passwords and print
// them once. Every seeded account must choose its own password at first sign-in.
const oneTime = () => "Demo-" + crypto.randomBytes(9).toString("base64url") + "7!";
const SA_PASSWORD = process.env.SUPERADMIN_PASSWORD || oneTime();
const USER_PASSWORD = process.env.DEMO_PASSWORD || oneTime();
const COMPANY_A = "Northstar Cloud";
const COMPANY_B = "Helix Robotics";

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(fs.readFileSync(path.join(ROOT, "lib", "schema.sql"), "utf8"));
if (!db.prepare("PRAGMA table_info(users)").all().some((c) => c.name === "must_change_password"))
  db.exec("ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0");
db.prepare("INSERT OR IGNORE INTO platform_settings (id) VALUES (1)").run();

// Platform Super Admin (created if missing; password reset only when DEMO_RESET_SUPERADMIN=1)
const sa = db.prepare("SELECT id FROM users WHERE is_super_admin = 1 LIMIT 1").get();
if (!sa) {
  db.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_super_admin, must_change_password) VALUES (NULL, ?, ?, ?, 1, 1)")
    .run(SA_EMAIL, "Platform Super Admin", bcrypt.hashSync(SA_PASSWORD, 10));
} else if (process.env.DEMO_RESET_SUPERADMIN === "1") {
  db.prepare("UPDATE users SET email = ?, password_hash = ?, status = 'active', must_change_password = 1 WHERE id = ?").run(SA_EMAIL, bcrypt.hashSync(SA_PASSWORD, 10), sa.id);
}

const pw = bcrypt.hashSync(USER_PASSWORD, 10);
const DEMO_EMAIL_DOMAINS = ["northstar.demo", "helix.demo"];

const seed = db.transaction(() => {
  // wipe previous demo data
  for (const name of [COMPANY_A, COMPANY_B]) {
    const t = db.prepare("SELECT id FROM tenants WHERE name = ?").get(name);
    if (t) {
      db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE tenant_id = ?)").run(t.id);
      db.prepare("DELETE FROM audit_log WHERE tenant_id = ?").run(t.id);
      db.prepare("DELETE FROM tenants WHERE id = ?").run(t.id);
    }
  }
  for (const d of DEMO_EMAIL_DOMAINS) db.prepare("DELETE FROM users WHERE email LIKE ? AND is_super_admin = 0").run(`%@${d}`);
  db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE is_super_admin = 1)").run();
  db.prepare("UPDATE sessions SET impersonate_tenant_id = NULL").run();

  const mkTenant = (name, slug, plan, seats) =>
    Number(db.prepare("INSERT INTO tenants (name, slug, plan_tier, seat_limit, report_schedule) VALUES (?, ?, ?, ?, 'weekly')").run(name, slug + "-" + Date.now().toString(36), plan, seats).lastInsertRowid);

  // ---------------- Company A ----------------
  const A = mkTenant(COMPANY_A, "northstar-cloud", "Growth", 25);
  const role = (n) => Number(db.prepare("INSERT INTO roles (tenant_id, name) VALUES (?, ?)").run(A, n).lastInsertRowid);
  const R = { ceo: role("CEO"), vp: role("VP of Customer Success"), dir: role("Director"), csm: role("CSM"), ops: role("RevOps Admin") };
  const bu = (n) => Number(db.prepare("INSERT INTO business_units (tenant_id, name) VALUES (?, ?)").run(A, n).lastInsertRowid);
  const BU = { ent: bu("Enterprise"), mm: bu("Mid-Market") };
  const user = (name, email, roleId, buId, mgr, admin = 0) =>
    Number(db.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, role_id, bu_id, reports_to, must_change_password) VALUES (?,?,?,?,?,?,?,?,1)")
      .run(A, email, name, pw, admin, roleId, buId, mgr).lastInsertRowid);
  const ceo = user("Maya Chen", "maya.chen@northstar.demo", R.ceo, null, null);
  const vp = user("Daniel Brooks", "daniel.brooks@northstar.demo", R.vp, null, ceo);
  const dir = user("Priya Nair", "priya.nair@northstar.demo", R.dir, BU.ent, vp);
  user("Jordan Lee", "jordan.lee@northstar.demo", R.csm, BU.ent, dir);
  user("Sofia Martinez", "sofia.martinez@northstar.demo", R.csm, BU.mm, dir);
  user("Alex Rivera", "alex.rivera@northstar.demo", R.ops, null, ceo, 1);

  const metric = (name, kind, format, direction, editable, options, description, order) =>
    Number(db.prepare("INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, description, sort_order) VALUES (?,?,?,?,?,?,?,?,?)")
      .run(A, name, kind, format, JSON.stringify(options), direction, editable, description, order).lastInsertRowid);
  const M = {
    arr: metric("ARR", "quantitative", "currency", "higher", "admin", [], "Annual recurring revenue under contract.", 0),
    adopt: metric("Product Adoption", "quantitative", "percent", "higher", "admin", [], "Share of licensed seats active in the last 30 days.", 1),
    attr: metric("Client Attrition Risk", "quantitative", "percent", "lower", "admin", [], "Modelled probability of logo or seat churn at renewal.", 2),
    sent: metric("Executive Sponsor Sentiment", "qualitative", "picklist", "higher", "csm", ["Champion", "Supportive", "Neutral", "Concerned", "Detractor"], "CSM read-out after the last executive touchpoint.", 3),
    days: metric("Days to Renewal", "quantitative", "number", "higher", "admin", [], "Calendar days until the contract renews.", 4),
    esc: metric("Open Escalations", "quantitative", "number", "lower", "admin", [], "Open P1/P2 tickets or executive complaints.", 5),
  };
  // health driver categories (column exists on databases created from lib/schema.sql since 2026-12-17)
  if (db.prepare("PRAGMA table_info(metrics)").all().some((x) => x.name === "category")) {
    const cat = db.prepare("UPDATE metrics SET category = ? WHERE id = ?");
    [[M.arr, "commercial"], [M.adopt, "adoption"], [M.attr, "commercial"], [M.sent, "sentiment"], [M.days, "commercial"], [M.esc, "operational"]].forEach(([id, c]) => cat.run(c, id));
  }
  const c = (metricId, cmp, value) => ({ type: "cond", metricId, cmp, value });
  const g = (op, ...children) => ({ type: "group", op, children });
  const rules = [
    ["Churn risk: attrition spike with weak adoption or a cold sponsor", g("AND", c(M.attr, ">", "15"), g("OR", c(M.adopt, "<", "40"), c(M.sent, "==", "Concerned"), c(M.sent, "==", "Detractor"))), -35, "red"],
    ["Renewal crunch: renewing within 90 days on weak adoption", g("AND", c(M.days, "<=", "90"), c(M.adopt, "<", "50")), -25, "yellow"],
    ["Executive sponsor has gone cold", g("OR", c(M.sent, "==", "Concerned"), c(M.sent, "==", "Detractor")), -20, "yellow"],
    ["Low product adoption", g("AND", c(M.adopt, "<", "40")), -15, "none"],
    ["High-value account under-adopted", g("AND", c(M.arr, ">=", "250000"), c(M.adopt, "<", "50")), -10, "yellow"],
    ["Multiple open escalations", g("AND", c(M.esc, ">=", "2")), -10, "none"],
  ];
  rules.forEach(([name, cond, pts, flag], i) =>
    db.prepare("INSERT INTO rules (tenant_id, name, condition_json, points, flag, sort_order) VALUES (?,?,?,?,?,?)").run(A, name, JSON.stringify(cond), pts, flag, i));

  // ---------------- Company B (isolation) ----------------
  const B = mkTenant(COMPANY_B, "helix-robotics", "Starter", 10);
  db.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, must_change_password) VALUES (?,?,?,?,1,1)").run(B, "admin@helix.demo", "Helix Admin", pw);
  db.prepare("INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, sort_order) VALUES (?, 'Adoption', 'quantitative', 'percent', '[]', 'higher', 'admin', 0)").run(B);
  return A;
});
const tenantA = seed();
db.close();

// ---------------- Excel upload file ----------------
const day = (n) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + n); return d; };
const accounts = [
  // name, owner, unit, ARR, adoption, attrition, sentiment, days to renewal, escalations
  ["Vertex Freight Systems", "jordan.lee@northstar.demo", "Enterprise", 420000, 0.34, 0.22, "Concerned", 58, 3],
  ["Halcyon Health Partners", "jordan.lee@northstar.demo", "Enterprise", 310000, 0.71, 0.06, "Champion", 210, 0],
  ["Quantica Labs", "sofia.martinez@northstar.demo", "Mid-Market", 96000, 0.46, 0.12, "Neutral", 75, 1],
  ["Brightline Retail Group", "sofia.martinez@northstar.demo", "Enterprise", 265000, 0.38, 0.18, "Detractor", 40, 2],
  ["Nimbus Payroll", "sofia.martinez@northstar.demo", "Mid-Market", 54000, 0.82, 0.03, "Supportive", 300, 0],
  ["Copperleaf Insurance", "jordan.lee@northstar.demo", "Enterprise", 188000, 0.57, 0.09, "Supportive", 120, 1],
  ["Orchid Biosciences", "jordan.lee@northstar.demo", "Mid-Market", 72000, 0.36, 0.11, "Concerned", 160, 0],
  ["Summit Field Services", "sofia.martinez@northstar.demo", "Mid-Market", 130000, 0.64, 0.07, "Champion", 25, 0],
];
const header = ["Account Name", "Account Owner", "Business Unit", "Renewal Date", "ARR", "Product Adoption", "Client Attrition Risk", "Executive Sponsor Sentiment", "Days to Renewal", "Open Escalations"];
const aoa = [header, ...accounts.map(([n, o, u, arr, ad, at, s, d, e]) => [n, o, u, day(d), arr, ad, at, s, d, e])];
const ws = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true });
for (let r = 2; r <= accounts.length + 1; r++) {
  ws[`D${r}`].z = "yyyy-mm-dd";
  ws[`E${r}`].z = "$#,##0";
  ws[`F${r}`].z = "0%";
  ws[`G${r}`].z = "0%";
}
ws["!cols"] = header.map((h) => ({ wch: Math.max(14, h.length + 2) }));
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, "Accounts");
const out = path.join(ROOT, "demo-accounts-upload.xlsx");
fs.writeFileSync(out, XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));

console.log(`Demo tenant "${COMPANY_A}" (id ${tenantA}) seeded: CEO -> VP of Customer Success -> Director -> 2 CSMs, 6 metrics, 6 rules.`);
console.log(`Isolation tenant "${COMPANY_B}" seeded.`);
console.log(process.env.DEMO_PASSWORD ? "Demo users use DEMO_PASSWORD." : `One-time demo user password (shown once): ${USER_PASSWORD}`);
if (!sa && !process.env.SUPERADMIN_PASSWORD) console.log(`One-time Super Admin password (shown once): ${SA_PASSWORD}`);
console.log("Every seeded account must choose its own password at first sign-in.");
console.log(`Wrote ${out} (${accounts.length} accounts).`);
