// Makes a scratch copy of data/retentia.db for recording Module 1. The live database is opened READ-ONLY.
// In the COPY only: Daniel Ortiz (Company Admin, Acme Cloud Corp) gets the demo password and a blank
// profile (no avatar, designation, dates, gender or country), so the walkthrough starts from a clean slate.
// Run it again before every re-recording: the walkthrough changes Daniel's password in the copy.
// Usage (from retentia/): node docs/videos/module-01-my-profile/prepare-scratch-db.cjs <scratch-folder>/data/retentia.db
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
  const r = db.prepare(`UPDATE users SET password_hash = ?, avatar_url = NULL, designation = NULL, joining_date = NULL,
    date_of_birth = NULL, gender = NULL, country = NULL WHERE email = 'daniel.ortiz@acmecloud.demo'`).run(bcrypt.hashSync(PW, 10));
  if (r.changes !== 1) throw new Error("Daniel Ortiz (daniel.ortiz@acmecloud.demo) not found in Acme Cloud Corp");
  db.prepare("DELETE FROM sessions").run();
  db.close();
  console.log(`Scratch DB ready: ${dest}`);
});
