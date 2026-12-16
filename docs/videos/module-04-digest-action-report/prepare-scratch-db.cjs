// Makes a scratch copy of data/retentia.db for recording Module 4. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) and Marcus Webb (CSM) get the demo password, so both can sign in on camera;
//   - Daniel's profile is set to how Module 1 leaves it (Male avatar 2, Head of Customer Success, United States),
//     so the modules join up when played back to back;
//   - Acme Cloud Corp gets a few weeks of earlier sample score history, so the weekly Digest has a "period start"
//     to compare against (two accounts slipped into Red this week, one Red account dropped further, one is new);
//   - a handful of the CSM-updated fields (Customer Sentiment, Executive Sponsor Engaged) are back-dated, or cleared,
//     so the "Stale manual fields" follow-up list has real rows for each owner;
//   - all sessions are cleared.
// Current scores, statuses, owners and renewal dates are left exactly as they are.
// Usage (from retentia/): node docs/videos/module-04-digest-action-report/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
const path = require("path"), fs = require("fs");
const nm = (m) => require(path.join(process.cwd(), "node_modules", m));
const D = nm("better-sqlite3"), bcrypt = nm("bcryptjs");
const dest = path.resolve(process.argv[2] || "");
const live = path.resolve("data/retentia.db");
if (!process.argv[2] || dest === live) throw new Error("Give a scratch path that is not data/retentia.db");
const PW = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());

// Days before today for each earlier score reading (all before the 7-day weekly window, so the last one is the baseline).
const HISTORY = {
  "Bluefin Logistics": [[28, 72, "green"], [21, 60, "yellow"], [14, 55, "yellow"], [8, 55, "yellow"]],
  "Lumen Edu Group": [[28, 100, "green"], [21, 100, "green"], [14, 85, "green"], [8, 85, "green"]],
  "Redwood Clinics": [[28, 45, "yellow"], [21, 35, "red"], [14, 25, "red"], [8, 25, "red"]],
  "Granite Peak Bank": [[28, 100, "green"], [14, 100, "green"], [8, 100, "green"]],
  "Tidewater Energy": [[28, 100, "green"], [14, 100, "green"], [8, 100, "green"]],
  "Polaris Media": [[28, 100, "green"], [14, 100, "green"], [8, 100, "green"]],
  // Media Scale is a new account: no earlier history ("new / no baseline")
};
// CSM-updated fields last refreshed this many days ago (null = never set)
const STALE = [
  ["Tidewater Energy", "Customer Sentiment", 75],
  ["Redwood Clinics", "Executive Sponsor Engaged", 66],
  ["Bluefin Logistics", "Customer Sentiment", 54],
  ["Granite Peak Bank", "Executive Sponsor Engaged", 41],
  ["Lumen Edu Group", "Customer Sentiment", 38],
  ["Polaris Media", "Executive Sponsor Engaged", null],
];
const sqlTs = (daysAgo, hh = "06:00:00") => new Date(Date.now() - daysAgo * 864e5).toISOString().slice(0, 10) + " " + hh;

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
  const m = db.prepare("UPDATE users SET password_hash = ? WHERE email = 'marcus.webb@acmecloud.demo'").run(hash);
  if (m.changes !== 1) throw new Error("Marcus Webb (marcus.webb@acmecloud.demo) not found");

  const t = db.prepare("SELECT id FROM tenants WHERE name = 'Acme Cloud Corp'").get();
  if (!t) throw new Error("Acme Cloud Corp not found");
  const acct = (name) => {
    const a = db.prepare("SELECT id FROM accounts WHERE tenant_id = ? AND name = ?").get(t.id, name);
    if (!a) throw new Error(`Account ${name} not found`);
    return a.id;
  };
  const metric = (name) => db.prepare("SELECT id FROM metrics WHERE tenant_id = ? AND name = ?").get(t.id, name).id;
  db.transaction(() => {
    // the account page lists history newest-id first, so Acme's history is re-written in date order
    const ins = db.prepare("INSERT INTO score_history (tenant_id, account_id, score, status, recorded_at) VALUES (?, ?, ?, ?, ?)");
    const existing = db.prepare("SELECT account_id, score, status, recorded_at FROM score_history WHERE tenant_id = ?").all(t.id);
    const all = [...existing];
    for (const [name, rows] of Object.entries(HISTORY)) for (const [ago, score, status] of rows) all.push({ account_id: acct(name), score, status, recorded_at: sqlTs(ago) });
    all.sort((x, y) => x.recorded_at.localeCompare(y.recorded_at) || x.account_id - y.account_id);
    db.prepare("DELETE FROM score_history WHERE tenant_id = ?").run(t.id);
    for (const r of all) ins.run(t.id, r.account_id, r.score, r.status, r.recorded_at);
    for (const [name, field, ago] of STALE) {
      if (ago == null) db.prepare("DELETE FROM metric_values WHERE account_id = ? AND metric_id = ?").run(acct(name), metric(field));
      else {
        const r = db.prepare("UPDATE metric_values SET updated_at = ? WHERE account_id = ? AND metric_id = ?").run(sqlTs(ago, "14:30:00"), acct(name), metric(field));
        if (r.changes !== 1) throw new Error(`${name} / ${field} has no value to back-date`);
      }
    }
  })();
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
