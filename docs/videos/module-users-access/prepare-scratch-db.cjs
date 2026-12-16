// Makes a scratch copy of data/retentia.db for recording the Users & Access module. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) gets the demo password, and his profile is set to how Module 1 leaves it
//     (Male avatar 2, Head of Customer Success, United States), so the modules join up when played back to back;
//   - Aisha Patel (CSM) gets the demo password too, so the video can show that a disabled person cannot sign in;
//   - any earlier run's new user (priya.shah@acmecloud.demo) is removed, so the walkthrough always starts the same way;
//   - all sessions are cleared.
// Users, roles, business units, reporting lines, access grants and accounts are left exactly as they are:
// the walkthrough adds Priya Shah, grants her extra access and hands Aisha's accounts to her on camera.
// Usage (from retentia/): node docs/videos/module-users-access/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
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
  const d = db.prepare(`UPDATE users SET password_hash = ?, avatar_url = '/avatars/preset-male-2.svg',
    designation = 'Head of Customer Success', country = 'United States' WHERE email = 'daniel.ortiz@acmecloud.demo'`).run(hash);
  if (d.changes !== 1) throw new Error("Daniel Ortiz (daniel.ortiz@acmecloud.demo) not found");
  const a = db.prepare("UPDATE users SET password_hash = ?, status = 'active' WHERE email = 'aisha.patel@acmecloud.demo'").run(hash);
  if (a.changes !== 1) throw new Error("Aisha Patel (aisha.patel@acmecloud.demo) not found");
  const t = db.prepare("SELECT id FROM tenants WHERE name = 'Acme Cloud Corp'").get();
  if (!t) throw new Error("Acme Cloud Corp not found");
  const old = db.prepare("SELECT id FROM users WHERE email = 'priya.shah@acmecloud.demo'").get();
  if (old) {
    db.prepare("DELETE FROM user_bu_grants WHERE user_id = ?").run(old.id);
    db.prepare("DELETE FROM user_account_grants WHERE user_id = ?").run(old.id);
    db.prepare("DELETE FROM users WHERE id = ?").run(old.id);
  }
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
