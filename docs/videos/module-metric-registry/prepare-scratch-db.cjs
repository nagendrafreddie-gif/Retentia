// Makes a scratch copy of data/retentia.db for recording the Metric Registry module. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) gets the demo password, and his profile is set to how Module 1 leaves it
//     (Male avatar 2, Head of Customer Success, United States), so the modules join up when played back to back;
//   - anything an earlier recording run added is put back (the Training Completion metric, Redwood Clinics' Customer
//     Sentiment), so the walkthrough always starts the same way;
//   - all sessions are cleared.
// Everything else (the six metrics, the six health rules, accounts and their values) is left exactly as it is:
// the walkthrough adds the metric, edits it, tries a delete and updates Redwood Clinics' values on camera.
// Usage (from retentia/): node docs/videos/module-metric-registry/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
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
  const t = db.prepare("SELECT id FROM tenants WHERE name = 'Acme Cloud Corp'").get();
  if (!t) throw new Error("Acme Cloud Corp not found");
  const d = db.prepare(`UPDATE users SET password_hash = ?, avatar_url = '/avatars/preset-male-2.svg',
    designation = 'Head of Customer Success', country = 'United States' WHERE email = 'daniel.ortiz@acmecloud.demo'`).run(hash);
  if (d.changes !== 1) throw new Error("Daniel Ortiz (daniel.ortiz@acmecloud.demo) not found");

  // the storyboard relies on these (fail loudly if the sample data has changed)
  const names = db.prepare("SELECT name FROM metrics WHERE tenant_id = ? ORDER BY sort_order, id").all(t.id).map((r) => r.name);
  db.prepare("DELETE FROM metrics WHERE tenant_id = ? AND name = 'Training Completion'").run(t.id); // undo an earlier run (values cascade)
  const want = ["Adoption", "Days to Renewal", "NPS", "Open Escalations", "Customer Sentiment", "Executive Sponsor Engaged"];
  const now = db.prepare("SELECT name FROM metrics WHERE tenant_id = ? ORDER BY sort_order, id").all(t.id).map((r) => r.name);
  if (JSON.stringify(now) !== JSON.stringify(want)) throw new Error("Unexpected Acme metrics: " + names.join(", "));
  want.forEach((n, i) => db.prepare("UPDATE metrics SET sort_order = ? WHERE tenant_id = ? AND name = ?").run(i, t.id, n));
  const redwood = db.prepare("SELECT id, score FROM accounts WHERE tenant_id = ? AND name = 'Redwood Clinics'").get(t.id);
  if (!redwood) throw new Error("Redwood Clinics not found");
  const sent = db.prepare("SELECT m.id FROM metrics m WHERE tenant_id = ? AND name = 'Customer Sentiment'").get(t.id);
  const v = db.prepare("SELECT value_text, source FROM metric_values WHERE account_id = ? AND metric_id = ?").get(redwood.id, sent.id);
  if (!v || v.value_text !== "Detractor" || v.source !== "import" || redwood.score !== 0)
    throw new Error(`Redwood Clinics is not in its sample state (score ${redwood.score}, sentiment ${v?.value_text} via ${v?.source})`);
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
