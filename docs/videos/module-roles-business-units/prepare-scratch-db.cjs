// Makes a scratch copy of data/retentia.db for recording the Roles & Business Units module. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) gets the demo password, and his profile is set to how Module 1 leaves it
//     (Male avatar 2, Head of Customer Success, United States), so the modules join up when played back to back;
//   - Marcus Webb (CSM, Enterprise) gets the demo password too, so the video can show what he sees after being granted a unit;
//   - anything an earlier recording run added is put back (Healthcare Pod unit, Team Lead / Onboarding Specialist roles,
//     CS Intern renamed, Mid-Market country, Redwood Clinics' unit, Marcus's extra access), so the walkthrough always starts the same way;
//   - all sessions are cleared.
// Everything else (users, reporting lines, accounts, the three units and four roles) is left exactly as it is:
// the walkthrough adds the sub-unit, moves an account, adds and renames roles and grants Marcus a unit on camera.
// Usage (from retentia/): node docs/videos/module-roles-business-units/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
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
  const m = db.prepare("UPDATE users SET password_hash = ?, status = 'active' WHERE email = 'marcus.webb@acmecloud.demo'").run(hash);
  if (m.changes !== 1) throw new Error("Marcus Webb (marcus.webb@acmecloud.demo) not found");
  const marcus = db.prepare("SELECT id FROM users WHERE email = 'marcus.webb@acmecloud.demo'").get();

  // undo anything an earlier run did (no-ops on a clean copy)
  const bu = (n) => db.prepare("SELECT id FROM business_units WHERE tenant_id = ? AND name = ?").get(t.id, n);
  const mid = bu("Mid-Market");
  if (!mid) throw new Error("Mid-Market unit not found");
  const pod = bu("Healthcare Pod");
  if (pod) {
    db.prepare("UPDATE accounts SET bu_id = ? WHERE bu_id = ? AND tenant_id = ?").run(mid.id, pod.id, t.id);
    db.prepare("UPDATE users SET bu_id = NULL WHERE bu_id = ? AND tenant_id = ?").run(pod.id, t.id);
    db.prepare("DELETE FROM user_bu_grants WHERE bu_id = ?").run(pod.id);
    db.prepare("DELETE FROM business_units WHERE id = ?").run(pod.id);
  }
  db.prepare("UPDATE business_units SET country = NULL, industry_sector = NULL WHERE id = ?").run(mid.id);
  db.prepare("UPDATE accounts SET bu_id = ? WHERE tenant_id = ? AND name = 'Redwood Clinics'").run(mid.id, t.id);
  db.prepare("DELETE FROM roles WHERE tenant_id = ? AND name IN ('Team Lead', 'Onboarding Specialist')").run(t.id);
  db.prepare("UPDATE roles SET name = 'CS Intern' WHERE tenant_id = ? AND name = 'CS Associate'").run(t.id);
  db.prepare("DELETE FROM user_bu_grants WHERE user_id = ?").run(marcus.id);
  db.prepare("DELETE FROM user_account_grants WHERE user_id = ?").run(marcus.id);
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
