// Restores a backup made by scripts/backup.mjs over the current database (H1).
// STOP THE APP FIRST. The current database is kept as data/pre-restore-<time>.db so nothing is lost.
//
//   node scripts/restore.mjs <backup folder> --yes
//
// Without --yes it only says what it would do.
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const DB_PATH = path.resolve(process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db"));
const DATA_DIR = path.dirname(DB_PATH);
const from = process.argv[2] && path.resolve(process.argv[2]);
if (!from || !fs.existsSync(path.join(from, "manifest.json"))) { console.error("Usage: node scripts/restore.mjs <backup folder> --yes"); process.exit(2); }

// refuse to restore an unverified backup
execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "restore-test.mjs"), from], { stdio: "inherit", env: process.env });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const keep = path.join(DATA_DIR, `pre-restore-${stamp}.db`);
console.log(`Will restore ${from}\n  over ${DB_PATH}\n  keeping the current database as ${keep}`);
if (!process.argv.includes("--yes")) { console.log("Dry run: add --yes to restore. Stop the app first."); process.exit(0); }

if (fs.existsSync(DB_PATH)) {
  const cur = new Database(DB_PATH, { fileMustExist: true });
  try { await cur.backup(keep); cur.pragma("wal_checkpoint(TRUNCATE)"); } finally { cur.close(); }
}
for (const ext of ["-wal", "-shm"]) fs.rmSync(DB_PATH + ext, { force: true });
fs.copyFileSync(path.join(from, "retentia.db"), DB_PATH);
if (fs.existsSync(path.join(from, "uploads"))) fs.cpSync(path.join(from, "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });
const d = new Database(DB_PATH, { readonly: true });
const ok = d.pragma("integrity_check", { simple: true });
d.close();
console.log(`Restored (integrity ${ok}). Start the app again.`);
