// Proves a backup can actually be restored, without touching the live database (H1).
//
//   node scripts/restore-test.mjs                 checks the newest backup in data/backups
//   node scripts/restore-test.mjs <backup folder> checks that one
//
// It copies the backup to a temporary folder and checks: every file's SHA-256 matches the manifest,
// SQLite integrity and foreign keys are fine, every table has the row count recorded at backup time,
// and the core data can be read (companies, users with password hashes, accounts with scores).
// Exit code 0 = restorable. Run it after every backup, or at least weekly.
import Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DB_PATH = path.resolve(process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db"));
const OUT_DIR = path.resolve(process.env.RETENTIA_BACKUP_DIR || path.join(path.dirname(DB_PATH), "backups"));
const sha256 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

function newest() {
  const all = fs.existsSync(OUT_DIR) ? fs.readdirSync(OUT_DIR).filter((n) => /^backup-.*-IST$/.test(n)).sort() : [];
  if (!all.length) throw new Error(`no backups in ${OUT_DIR}`);
  return path.join(OUT_DIR, all.at(-1));
}

const dir = path.resolve(process.argv[2] || newest());
const problems = [];
const work = fs.mkdtempSync(path.join(os.tmpdir(), "retentia-restore-test-"));
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"));
  fs.cpSync(dir, work, { recursive: true });
  for (const [rel, hash] of Object.entries(manifest.files)) {
    const f = path.join(work, ...rel.split("/"));
    if (!fs.existsSync(f)) problems.push(`missing file ${rel}`);
    else if (sha256(f) !== hash) problems.push(`file changed or damaged: ${rel}`);
  }
  if (!problems.length) {
    const d = new Database(path.join(work, "retentia.db"), { readonly: true, fileMustExist: true });
    try {
      const integrity = d.pragma("integrity_check", { simple: true });
      if (integrity !== "ok") problems.push(`integrity check: ${integrity}`);
      const fk = d.pragma("foreign_key_check");
      if (fk.length) problems.push(`${fk.length} broken foreign key reference(s)`);
      for (const [t, n] of Object.entries(manifest.counts)) {
        const now = d.prepare(`SELECT COUNT(*) n FROM "${t}"`).get().n;
        if (now !== n) problems.push(`table ${t}: ${now} rows, manifest says ${n}`);
      }
      const sa = d.prepare("SELECT COUNT(*) n FROM users WHERE is_super_admin = 1 AND password_hash LIKE '$2%'").get().n;
      if (sa < 1) problems.push("no Super Admin with a password in the backup");
      d.prepare("SELECT t.name, COUNT(a.id) n, AVG(a.score) s FROM tenants t LEFT JOIN accounts a ON a.tenant_id = t.id GROUP BY t.id").all();
    } finally { d.close(); }
  }
  if (problems.length) { console.error(`RESTORE TEST FAILED for ${path.basename(dir)}:\n- ${problems.join("\n- ")}`); process.exitCode = 1; }
  else console.log(`RESTORE TEST OK for ${path.basename(dir)}: ${Object.keys(manifest.files).length} file(s) verified, ${manifest.counts.tenants ?? 0} companies, ${manifest.counts.users ?? 0} users, ${manifest.counts.accounts ?? 0} accounts`);
} catch (e) {
  console.error(`RESTORE TEST FAILED for ${path.basename(dir)}: ${e.message}`);
  process.exitCode = 1;
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
