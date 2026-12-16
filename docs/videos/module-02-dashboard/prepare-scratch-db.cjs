// Makes a scratch copy of data/retentia.db for recording Module 2. The live database is opened READ-ONLY.
// In the COPY only:
//   - Daniel Ortiz (Company Admin) and Marcus Webb (CSM) get the demo password, so both can sign in on camera;
//   - Daniel's profile is set to how Module 1 leaves it (Male avatar 2, Head of Customer Success, United States),
//     so the two modules join up when played back to back;
//   - all sessions are cleared.
// Usage (from retentia/): node docs/videos/module-02-dashboard/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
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
  const m = db.prepare("UPDATE users SET password_hash = ? WHERE email = 'marcus.webb@acmecloud.demo'").run(hash);
  if (m.changes !== 1) throw new Error("Marcus Webb (marcus.webb@acmecloud.demo) not found");
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
