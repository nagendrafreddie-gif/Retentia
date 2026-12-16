// Makes a scratch copy of data/retentia.db for recording the Scoring & Schedule module. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) gets the demo password, and his profile is set to how Module 1 leaves it
//     (Male avatar 2, Head of Customer Success, United States), so the modules join up when played back to back;
//   - Acme's Scoring & Schedule settings are checked (weekly, base 100, Green >= 70, Amber >= 40, renewals 90 days,
//     stale after 30 days), as are the six rules and the seven account scores, so the walkthrough always starts the same way;
//   - all sessions are cleared.
// Everything else is left exactly as it is: the walkthrough changes the settings on camera, and puts them back at the end.
// Usage (from retentia/): node docs/videos/module-scoring-schedule/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
const path = require("path"), fs = require("fs");
const nm = (m) => require(path.join(process.cwd(), "node_modules", m));
const D = nm("better-sqlite3"), bcrypt = nm("bcryptjs");
const dest = path.resolve(process.argv[2] || "");
const live = path.resolve("data/retentia.db");
if (!process.argv[2] || dest === live) throw new Error("Give a scratch path that is not data/retentia.db");
const PW = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());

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

  // the storyboard relies on these (fail loudly if the sample data has changed)
  const want = { report_schedule: "weekly", base_score: 100, green_min: 70, yellow_min: 40, renewal_window_days: 90, stale_days: 30 };
  for (const [k, v] of Object.entries(want)) if (t[k] !== v) throw new Error(`Acme ${k} is ${t[k]}, expected ${v}`);
  const rules = db.prepare("SELECT name FROM rules WHERE tenant_id = ? AND active = 1").all(t.id);
  if (rules.length !== 6) throw new Error("Expected the six sample Acme rules, found " + rules.map((r) => r.name).join(" | "));
  const acc = Object.fromEntries(db.prepare("SELECT name, score, status, renewal_date FROM accounts WHERE tenant_id = ?").all(t.id).map((a) => [a.name, `${a.score} ${a.status} ${a.renewal_date}`]));
  const expect = {
    "Bluefin Logistics": "0 red 2027-01-26", "Granite Peak Bank": "100 green 2027-08-09", "Lumen Edu Group": "70 red 2027-02-20",
    "Media Scale": "80 yellow 2028-12-14", "Polaris Media": "100 green 2027-10-28", "Redwood Clinics": "0 red 2027-01-11",
    "Tidewater Energy": "100 green 2027-05-11",
  };
  if (Object.keys(acc).length !== 7) throw new Error("Expected 7 Acme accounts, found " + Object.keys(acc).join(", "));
  for (const [n, s] of Object.entries(expect)) if (acc[n] !== s) throw new Error(`${n} is not in its sample state (${acc[n]}, expected ${s})`);
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
