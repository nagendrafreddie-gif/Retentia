// Makes a scratch copy of data/retentia.db for recording the Accounts module. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) gets the demo password, and his profile is set to how Module 1 leaves it
//     (Male avatar 2, Head of Customer Success, United States), so the modules join up when played back to back;
//   - Acme Cloud Corp gets an "ARR" currency metric (annual recurring revenue, Import / Admin only, last in the
//     registry) with a sample value on each of its 7 accounts, so the Parent / Child family roll-up has money to add up
//     (without a currency metric the roll-up shows "No currency (ARR) metric configured"). Module 5 adds the same metric;
//   - a few weeks of earlier sample score history (the same readings Module 4 uses), so each account's "Score history"
//     panel has more than one line;
//   - the sample state the storyboard relies on is checked (7 top-level accounts, Lumen Edu Group Red at 70 because of
//     the "Renewal at risk" rule, Adoption 44%, Neutral sentiment) and the copy refuses to be made if it has changed;
//   - all sessions are cleared.
// Everything else is left exactly as it is. The walkthrough changes the copy on camera (a metric update, an edited
// parent, two new child accounts, an owner change, a recalculation and a delete), so make a fresh copy before every
// recording run (stop the scratch server first: it holds the file open).
// Usage (from retentia/): node docs/videos/module-accounts/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
const path = require("path"), fs = require("fs");
const nm = (m) => require(path.join(process.cwd(), "node_modules", m));
const D = nm("better-sqlite3"), bcrypt = nm("bcryptjs");
const dest = path.resolve(process.argv[2] || "");
const live = path.resolve("data/retentia.db");
if (!process.argv[2] || dest === live) throw new Error("Give a scratch path that is not data/retentia.db");
const PW = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());

const ARR = {
  "Bluefin Logistics": 180000, "Granite Peak Bank": 420000, "Lumen Edu Group": 95000, "Redwood Clinics": 140000,
  "Tidewater Energy": 260000, "Polaris Media": 310000, "Media Scale": 48000,
};
// days before today, score, status (all older than the current reading)
const HISTORY = {
  "Bluefin Logistics": [[28, 72, "green"], [21, 60, "yellow"], [14, 55, "yellow"], [8, 55, "yellow"]],
  "Lumen Edu Group": [[28, 100, "green"], [21, 100, "green"], [14, 85, "green"], [8, 85, "green"]],
  "Redwood Clinics": [[28, 45, "yellow"], [21, 35, "red"], [14, 25, "red"], [8, 25, "red"]],
  "Granite Peak Bank": [[28, 100, "green"], [14, 100, "green"], [8, 100, "green"]],
  "Tidewater Energy": [[28, 100, "green"], [14, 100, "green"], [8, 100, "green"]],
  "Polaris Media": [[28, 100, "green"], [14, 100, "green"], [8, 100, "green"]],
};
const sqlTs = (daysAgo, hh = "06:00:00") => new Date(Date.now() - daysAgo * 864e5).toISOString().slice(0, 10) + " " + hh;

fs.mkdirSync(path.dirname(dest), { recursive: true });
for (const s of ["", "-wal", "-shm"]) fs.rmSync(dest + s, { force: true });
const src = new D(live, { readonly: true, fileMustExist: true });
src.backup(dest).then(() => {
  src.close();
  const db = new D(dest);
  const hash = bcrypt.hashSync(PW, 10);
  const t = db.prepare("SELECT * FROM tenants WHERE name = 'Acme Cloud Corp'").get();
  if (!t) throw new Error("Acme Cloud Corp not found");
  const d = db.prepare(`UPDATE users SET password_hash = ?, avatar_url = '/avatars/preset-male-2.svg',
    designation = 'Head of Customer Success', country = 'United States' WHERE email = 'daniel.ortiz@acmecloud.demo'`).run(hash);
  if (d.changes !== 1) throw new Error("Daniel Ortiz (daniel.ortiz@acmecloud.demo) not found");

  // the sample state the storyboard relies on (fail loudly if it has changed)
  const accts = db.prepare("SELECT id, name, parent_account_id, status, score FROM accounts WHERE tenant_id = ? ORDER BY name").all(t.id);
  const names = accts.map((a) => a.name).join(",");
  if (names !== Object.keys(ARR).sort().join(",")) throw new Error("Acme's accounts are not the 7 sample accounts: " + names);
  if (accts.some((a) => a.parent_account_id != null)) throw new Error("Acme already has Child accounts");
  const lumen = accts.find((a) => a.name === "Lumen Edu Group");
  if (lumen.status !== "red" || lumen.score !== 70) throw new Error(`Lumen Edu Group is ${lumen.status} ${lumen.score}, expected red 70`);
  const val = (acc, metric) => db.prepare(`SELECT v.value_num, v.value_text FROM metric_values v JOIN metrics m ON m.id = v.metric_id
    JOIN accounts a ON a.id = v.account_id WHERE a.tenant_id = ? AND a.name = ? AND m.name = ?`).get(t.id, acc, metric);
  if (val("Lumen Edu Group", "Adoption")?.value_num !== 44 || val("Lumen Edu Group", "Customer Sentiment")?.value_text !== "Neutral")
    throw new Error("Lumen Edu Group's Adoption / Customer Sentiment are not 44% / Neutral");
  if (db.prepare("SELECT 1 FROM metrics WHERE tenant_id = ? AND format = 'currency'").get(t.id)) throw new Error("Acme already has a currency metric");

  db.transaction(() => {
    const order = db.prepare("SELECT COALESCE(MAX(sort_order), -1) + 1 n FROM metrics WHERE tenant_id = ?").get(t.id).n;
    const mid = Number(db.prepare("INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, description, sort_order) VALUES (?,?,?,?,?,?,?,?,?)")
      .run(t.id, "ARR", "quantitative", "currency", "[]", "higher", "admin", "Annual recurring revenue today (USD).", order).lastInsertRowid);
    const ins = db.prepare("INSERT INTO metric_values (tenant_id, account_id, metric_id, value_num, value_text, source, updated_at) VALUES (?,?,?,?,NULL,'import','2026-12-12 15:08:13')");
    for (const a of accts) ins.run(t.id, a.id, mid, ARR[a.name]);

    // the account page lists history newest-id first, so Acme's history is re-written in date order
    const id = (name) => accts.find((a) => a.name === name).id;
    const existing = db.prepare("SELECT account_id, score, status, recorded_at FROM score_history WHERE tenant_id = ?").all(t.id);
    const all = [...existing];
    for (const [name, rows] of Object.entries(HISTORY)) for (const [ago, score, status] of rows) all.push({ account_id: id(name), score, status, recorded_at: sqlTs(ago) });
    all.sort((x, y) => x.recorded_at.localeCompare(y.recorded_at) || x.account_id - y.account_id);
    db.prepare("DELETE FROM score_history WHERE tenant_id = ?").run(t.id);
    const h = db.prepare("INSERT INTO score_history (tenant_id, account_id, score, status, recorded_at) VALUES (?, ?, ?, ?, ?)");
    for (const r of all) h.run(t.id, r.account_id, r.score, r.status, r.recorded_at);
  })();
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
