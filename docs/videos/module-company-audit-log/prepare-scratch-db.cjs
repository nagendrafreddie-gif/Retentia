// Makes a scratch copy of data/retentia.db for recording the Company Audit Log module. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) gets the demo password, and his profile is set to how Module 1 leaves it
//     (Male avatar 2, Head of Customer Success, United States), so the modules join up when played back to back;
//   - the Acme Company Audit Log is checked against the entries the narration describes (fail loudly if the sample
//     data has changed), as is Polaris Media's Customer Sentiment (Advocate), which the walkthrough changes on camera;
//   - all sessions are cleared.
// Everything else is left exactly as it is. The walkthrough adds audit entries on camera (a Customer Sentiment change on
// Polaris Media and putting it back), so make a fresh copy before every recording run.
// Usage (from retentia/): node docs/videos/module-company-audit-log/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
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

  // the storyboard relies on these company-scope entries, newest first (fail loudly if the sample data has changed)
  const want = [
    "daniel.ortiz user.avatar.update", "daniel.ortiz user.access_grants.set", "daniel.ortiz account.create",
    "daniel.ortiz scores.recalculate_all", "daniel.ortiz user.create", "daniel.ortiz role.create", "daniel.ortiz bu.create",
    "daniel.ortiz user.password.change", "marcus.webb user.password.change", "superadmin* user.reset_password",
    "superadmin* import.complete", ...Array(6).fill("superadmin* account.import"), ...Array(4).fill("superadmin* user.create"),
    "superadmin* bu.create", "superadmin* role.create",
  ];
  const got = db.prepare(`SELECT actor_email, via_impersonation, action FROM audit_log WHERE scope = 'company' AND tenant_id = ? ORDER BY id DESC`)
    .all(t.id).map((r) => `${r.actor_email.split("@")[0]}${r.via_impersonation ? "*" : ""} ${r.action}`);
  if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error("Acme's Company Audit Log is not in its sample state:\n" + got.join("\n"));
  const s = db.prepare(`SELECT v.value_text FROM metric_values v JOIN metrics m ON m.id = v.metric_id JOIN accounts a ON a.id = v.account_id
    WHERE a.tenant_id = ? AND a.name = 'Polaris Media' AND m.name = 'Customer Sentiment'`).get(t.id);
  if (s?.value_text !== "Advocate") throw new Error(`Polaris Media's Customer Sentiment is ${s?.value_text}, expected Advocate`);
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
