// Initializes the local SQLite database and seeds ONLY the Platform Super Admin.
// Usage: npm run db:init   |   npm run db:reset (deletes the DB first)
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db");
const EMAIL = "superadmin@platform.io";
// No built-in default: SUPERADMIN_PASSWORD, or a one-time password printed once. Changed at first sign-in.
const PASSWORD = process.env.SUPERADMIN_PASSWORD || "Init-" + crypto.randomBytes(9).toString("base64url") + "7!";

if (process.argv.includes("--reset")) {
  for (const f of [DB_PATH, DB_PATH + "-wal", DB_PATH + "-shm"]) if (fs.existsSync(f)) fs.rmSync(f);
  console.log("Deleted existing database.");
}
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.exec(fs.readFileSync(path.join(process.cwd(), "lib", "schema.sql"), "utf8"));
// additive migration: sliding-session column (older DBs); old long-lived sessions are dropped
if (!db.prepare("PRAGMA table_info(sessions)").all().some((c) => c.name === "last_activity")) {
  db.exec("ALTER TABLE sessions ADD COLUMN last_activity TEXT");
  db.exec("DELETE FROM sessions");
}
// additive migrations (mirror lib/db.ts): user profile fields, business-unit hierarchy + metadata
const addColumns = (table, defs) => {
  const have = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name));
  for (const [col, def] of Object.entries(defs)) if (!have.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
};
addColumns("users", { must_change_password: "INTEGER NOT NULL DEFAULT 0", designation: "TEXT", joining_date: "TEXT", date_of_birth: "TEXT", gender: "TEXT", country: "TEXT", avatar_url: "TEXT" });
addColumns("business_units", { parent_bu_id: "INTEGER REFERENCES business_units(id) ON DELETE SET NULL", country: "TEXT", industry_sector: "TEXT" });
db.exec("CREATE INDEX IF NOT EXISTS idx_bu_parent ON business_units(parent_bu_id)");
db.prepare("INSERT OR IGNORE INTO platform_settings (id) VALUES (1)").run();
const sa = db.prepare("SELECT email FROM users WHERE is_super_admin = 1 LIMIT 1").get();
if (!sa) {
  db.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_super_admin, must_change_password) VALUES (NULL, ?, ?, ?, 1, 1)")
    .run(EMAIL, "Platform Super Admin", bcrypt.hashSync(PASSWORD, 10));
  console.log(process.env.SUPERADMIN_PASSWORD
    ? `Seeded Platform Super Admin: ${EMAIL} (password from SUPERADMIN_PASSWORD)`
    : `Seeded Platform Super Admin: ${EMAIL} / one-time password (shown once): ${PASSWORD}`);
  console.log("A new password is required at first sign-in.");
} else {
  console.log(`Platform Super Admin already exists: ${sa.email}`);
}
console.log(`Database ready at ${DB_PATH}`);
db.close();
