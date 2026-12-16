// Makes a scratch copy of data/retentia.db for recording Module 5. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) gets the demo password, and his profile is set to how Module 1 leaves it
//     (Male avatar 2, Head of Customer Success, United States), so the modules join up when played back to back;
//   - Acme Cloud Corp gets five extra metrics in its Metric Registry, the same way a Company Admin adds them on the
//     Metric Registry page: ARR (current annual revenue, which also switches on the Dashboard's ARR figures) and four
//     history columns (Revenue 12 Months Ago, Adoption 6 Months Ago, Renewals Completed, Years as Customer).
//     They are created the way createMetricAction creates them, and logged in the Company Audit Log as metric.create,
//     so the sample spreadsheet's columns all match the import template;
//   - all sessions are cleared.
// Accounts, scores, owners, renewal dates and metric values are left exactly as they are: the import on camera adds the rest.
// Usage (from retentia/): node docs/videos/module-05-import-excel-csv/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
const path = require("path"), fs = require("fs");
const nm = (m) => require(path.join(process.cwd(), "node_modules", m));
const D = nm("better-sqlite3"), bcrypt = nm("bcryptjs");
const dest = path.resolve(process.argv[2] || "");
const live = path.resolve("data/retentia.db");
if (!process.argv[2] || dest === live) throw new Error("Give a scratch path that is not data/retentia.db");
const PW = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());

// name, format, direction, description (all "quantitative", editable by Import / Admin)
const NEW_METRICS = [
  ["ARR", "currency", "higher", "Annual recurring revenue today (USD)."],
  ["Revenue 12 Months Ago", "currency", "higher", "Annual contract value one year ago (USD), from the renewal history."],
  ["Adoption 6 Months Ago", "percent", "higher", "Product adoption six months ago, from the usage history."],
  ["Renewals Completed", "number", "higher", "Number of past renewal cycles completed."],
  ["Years as Customer", "number", "higher", "Full years since the first contract."],
];

fs.mkdirSync(path.dirname(dest), { recursive: true });
for (const s of ["", "-wal", "-shm"]) fs.rmSync(dest + s, { force: true });
const src = new D(live, { readonly: true, fileMustExist: true });
src.backup(dest).then(() => {
  src.close();
  const db = new D(dest);
  const hash = bcrypt.hashSync(PW, 10);
  const d = db.prepare(`UPDATE users SET password_hash = ?, avatar_url = '/avatars/preset-male-2.svg',
    designation = 'Head of Customer Success', country = 'United States' WHERE email = 'daniel.ortiz@acmecloud.demo'`).run(hash);
  if (d.changes !== 1) throw new Error("Daniel Ortiz (daniel.ortiz@acmecloud.demo) not found");
  const t = db.prepare("SELECT id FROM tenants WHERE name = 'Acme Cloud Corp'").get();
  if (!t) throw new Error("Acme Cloud Corp not found");
  const daniel = db.prepare("SELECT id, email FROM users WHERE email = 'daniel.ortiz@acmecloud.demo'").get();
  const cols = db.prepare("PRAGMA table_info(audit_log)").all().map((c) => c.name);
  db.transaction(() => {
    for (const [name, format, direction, description] of NEW_METRICS) {
      if (db.prepare("SELECT 1 FROM metrics WHERE tenant_id = ? AND name = ?").get(t.id, name)) continue;
      const order = db.prepare("SELECT COALESCE(MAX(sort_order), -1) + 1 n FROM metrics WHERE tenant_id = ?").get(t.id).n;
      db.prepare("INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, description, sort_order) VALUES (?,?,?,?,?,?,?,?,?)")
        .run(t.id, name, "quantitative", format, "[]", direction, "admin", description, order);
      // same audit entry the Metric Registry page writes (backdated a day: set up before the import)
      const row = { tenant_id: t.id, scope: "company", action: "metric.create", actor_id: daniel.id, via_impersonation: 0, actor_email: daniel.email,
        details: JSON.stringify({ name, kind: "quantitative", format, direction, editable_by: "admin", description, options: "" }),
        created_at: new Date(Date.now() - 864e5).toISOString().replace("T", " ").slice(0, 19) };
      const use = Object.keys(row).filter((k) => cols.includes(k));
      db.prepare(`INSERT INTO audit_log (${use.join(",")}) VALUES (${use.map(() => "?").join(",")})`).run(...use.map((k) => row[k]));
    }
  })();
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
