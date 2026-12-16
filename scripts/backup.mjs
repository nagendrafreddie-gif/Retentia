// Backup of the Retentia database and uploaded files (H1). Safe to run while the app is running:
// it uses SQLite's online backup, so the copy is consistent even during imports.
//
//   node scripts/backup.mjs
//
// Each run writes data/backups/backup-<IST time>/ with:
//   retentia.db     consistent copy of the database (checked with PRAGMA integrity_check)
//   uploads/        copy of uploaded files (profile photos)
//   manifest.json   row counts, SHA-256 of every file, the git commit it was taken at
// Environment:
//   RETENTIA_DB_PATH          database to back up (default data/retentia.db)
//   RETENTIA_BACKUP_DIR       where backups go (default data/backups)
//   RETENTIA_BACKUP_KEEP      how many backup-* folders to keep (default 30; older ones are deleted)
//   RETENTIA_BACKUP_COPY_TO   optional second location, e.g. a OneDrive / Google Drive synced folder or a
//                             network share, so a copy lives off this machine
// Exit code 0 = backup written and verified; anything else = failed (schedulers can alert on it).
import Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const DB_PATH = path.resolve(process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db"));
const DATA_DIR = path.dirname(DB_PATH);
const OUT_DIR = path.resolve(process.env.RETENTIA_BACKUP_DIR || path.join(DATA_DIR, "backups"));
const KEEP = Math.max(1, Number(process.env.RETENTIA_BACKUP_KEEP || 30));
const COPY_TO = process.env.RETENTIA_BACKUP_COPY_TO ? path.resolve(process.env.RETENTIA_BACKUP_COPY_TO) : null;

const istStamp = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}-${p.minute}-${p.second}-IST`;
};
const sha256 = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const log = (msg) => {
  const line = `${new Date().toISOString()} ${msg}`;
  console.log(line);
  try { fs.mkdirSync(OUT_DIR, { recursive: true }); fs.appendFileSync(path.join(OUT_DIR, "backup.log"), line + "\n"); } catch { /* logging must not stop a backup */ }
};

export function tableCounts(file) {
  const d = new Database(file, { readonly: true, fileMustExist: true });
  try {
    const tables = d.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
    return Object.fromEntries(tables.map((t) => [t, d.prepare(`SELECT COUNT(*) n FROM "${t}"`).get().n]));
  } finally { d.close(); }
}

function copyDir(from, to, files, rel = "") {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name), r = path.posix.join(rel, e.name);
    if (e.isDirectory()) copyDir(a, b, files, r);
    else if (e.isFile()) { fs.copyFileSync(a, b); files[`uploads/${r}`] = sha256(b); }
  }
}

async function main() {
  if (!fs.existsSync(DB_PATH)) throw new Error(`database not found: ${DB_PATH}`);
  const name = `backup-${istStamp()}`;
  const dir = path.join(OUT_DIR, name);
  const tmp = dir + ".partial";
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  const t0 = Date.now();

  // 1. consistent online copy of the database
  const src = new Database(DB_PATH, { readonly: true, fileMustExist: true });
  try { await src.backup(path.join(tmp, "retentia.db")); } finally { src.close(); }
  // 2. verify the copy before calling it a backup
  const check = new Database(path.join(tmp, "retentia.db"), { readonly: true });
  let integrity;
  try { integrity = check.pragma("integrity_check", { simple: true }); } finally { check.close(); }
  if (integrity !== "ok") throw new Error(`integrity check of the copy failed: ${integrity}`);
  // 3. uploaded files
  const files = { "retentia.db": sha256(path.join(tmp, "retentia.db")) };
  copyDir(path.join(DATA_DIR, "uploads"), path.join(tmp, "uploads"), files);
  // 4. manifest
  let commit = null;
  try { commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: path.dirname(path.dirname(DB_PATH)), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { /* git is optional */ }
  const manifest = { createdAt: new Date().toISOString(), source: DB_PATH, integrity, commit, counts: tableCounts(path.join(tmp, "retentia.db")), files };
  fs.writeFileSync(path.join(tmp, "manifest.json"), JSON.stringify(manifest, null, 1));
  fs.renameSync(tmp, dir); // only complete, verified backups get a backup-* name

  // 5. optional second copy away from this machine
  if (COPY_TO) {
    fs.mkdirSync(COPY_TO, { recursive: true });
    fs.cpSync(dir, path.join(COPY_TO, name), { recursive: true });
  }
  // 6. rotation: keep the newest KEEP backups (only folders this script made)
  for (const where of [OUT_DIR, COPY_TO].filter(Boolean)) {
    const all = fs.readdirSync(where).filter((n) => /^backup-\d{4}-\d{2}-\d{2}T[\d-]+-IST$/.test(n)).sort();
    for (const old of all.slice(0, Math.max(0, all.length - KEEP))) fs.rmSync(path.join(where, old), { recursive: true, force: true });
  }
  const mb = (fs.statSync(path.join(dir, "retentia.db")).size / 1048576).toFixed(1);
  log(`OK ${name}: ${mb} MB database, ${Object.keys(files).length - 1} uploaded file(s), ${manifest.counts.accounts ?? 0} accounts, ${((Date.now() - t0) / 1000).toFixed(1)} s${COPY_TO ? `, copied to ${COPY_TO}` : ""}`);
  return dir;
}

main().then((dir) => { if (process.argv.includes("--print-path")) console.log(dir); })
  .catch((e) => { log(`FAILED: ${e.message}`); process.exit(1); });
