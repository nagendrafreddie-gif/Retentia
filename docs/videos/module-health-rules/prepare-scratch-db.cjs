// Makes a scratch copy of data/retentia.db for recording the Health Rules module. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) gets the demo password, and his profile is set to how Module 1 leaves it
//     (Male avatar 2, Head of Customer Success, United States), so the modules join up when played back to back;
//   - a leftover "Adoption slipping with warning signs" rule is removed (it never exists in the live database), and the
//     six sample rules, the thresholds and four account scores are checked, so the walkthrough always starts the same way;
//   - all sessions are cleared.
// Everything else (the six metrics, the six health rules, the accounts and their values) is left exactly as it is:
// the walkthrough builds, edits, pauses and deletes its own rule on camera.
// Usage (from retentia/): node docs/videos/module-health-rules/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
const path = require("path"), fs = require("fs");
const nm = (m) => require(path.join(process.cwd(), "node_modules", m));
const D = nm("better-sqlite3"), bcrypt = nm("bcryptjs");
const dest = path.resolve(process.argv[2] || "");
const live = path.resolve("data/retentia.db");
if (!process.argv[2] || dest === live) throw new Error("Give a scratch path that is not data/retentia.db");
const PW = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());
const NEW_RULE = "Adoption slipping with warning signs";

fs.mkdirSync(path.dirname(dest), { recursive: true });
for (const s of ["", "-wal", "-shm"]) fs.rmSync(dest + s, { force: true });
const src = new D(live, { readonly: true, fileMustExist: true });
src.backup(dest).then(() => {
  src.close();
  const db = new D(dest);
  const hash = bcrypt.hashSync(PW, 10);
  const t = db.prepare("SELECT id FROM tenants WHERE name = 'Acme Cloud Corp'").get();
  if (!t) throw new Error("Acme Cloud Corp not found");
  const d = db.prepare(`UPDATE users SET password_hash = ?, avatar_url = '/avatars/preset-male-2.svg',
    designation = 'Head of Customer Success', country = 'United States' WHERE email = 'daniel.ortiz@acmecloud.demo'`).run(hash);
  if (d.changes !== 1) throw new Error("Daniel Ortiz (daniel.ortiz@acmecloud.demo) not found");

  // the storyboard relies on these (fail loudly if the sample data has changed)
  db.prepare("DELETE FROM rules WHERE tenant_id = ? AND name = ?").run(t.id, NEW_RULE); // undo an earlier run
  const rules = db.prepare("SELECT name, active FROM rules WHERE tenant_id = ? ORDER BY sort_order, id").all(t.id);
  const want = ["Renewal at risk", "Low adoption", "Negative sentiment", "NPS detractor territory", "Multiple open escalations", "No executive sponsor engagement"];
  if (rules.length !== want.length || !rules.every((r, i) => r.name.startsWith(want[i]) && r.active === 1))
    throw new Error("Unexpected Acme rules: " + rules.map((r) => r.name).join(" | "));
  const tn = db.prepare("SELECT base_score b, green_min g, yellow_min y FROM tenants WHERE id = ?").get(t.id);
  if (tn.b !== 100 || tn.g !== 70 || tn.y !== 40) throw new Error(`Unexpected Acme thresholds ${JSON.stringify(tn)}`);
  const acc = Object.fromEntries(db.prepare("SELECT name, score, status FROM accounts WHERE tenant_id = ?").all(t.id).map((a) => [a.name, `${a.score} ${a.status}`]));
  const expect = { "Tidewater Energy": "100 green", "Lumen Edu Group": "70 red", "Media Scale": "80 yellow", "Redwood Clinics": "0 red" };
  for (const [n, s] of Object.entries(expect)) if (acc[n] !== s) throw new Error(`${n} is not in its sample state (${acc[n]}, expected ${s})`);
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
