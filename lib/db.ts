import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db");
/** folder holding the database; uploaded files live beside it (e.g. uploads/avatars) */
export const DATA_DIR = path.dirname(DB_PATH);

export const DEFAULT_SUPERADMIN_EMAIL = "superadmin@platform.io";

/**
 * Passwords that were once printed in the README, manuals or seed scripts. Any account still using
 * one is made to choose a new password at its next sign-in, and they can never be set again.
 */
export const PUBLISHED_PASSWORDS = ["ChangeMe@2026", "Demo@2026"];

/** bump when migrate() gains steps, so a hot-reloaded dev server re-runs it on its cached handle */
const MIGRATION_VERSION = 11;

type G = typeof globalThis & { __retentiaDb?: Database.Database; __retentiaMigratedV?: number };

function init(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  const schema = fs.readFileSync(path.join(process.cwd(), "lib", "schema.sql"), "utf8");
  db.exec(schema);
  migrate(db);
  db.prepare("INSERT OR IGNORE INTO platform_settings (id) VALUES (1)").run();
  const sa = db.prepare("SELECT id FROM users WHERE is_super_admin = 1 LIMIT 1").get();
  if (!sa) {
    // No built-in default: SUPERADMIN_PASSWORD from the environment, otherwise a one-time random password
    // printed once to the server log. Either way it must be replaced at the first sign-in.
    const fromEnv = process.env.SUPERADMIN_PASSWORD;
    const pw = fromEnv || "Init-" + crypto.randomBytes(9).toString("base64url") + "7!";
    db.prepare(
      "INSERT INTO users (tenant_id, email, name, password_hash, is_super_admin, must_change_password) VALUES (NULL, ?, ?, ?, 1, 1)"
    ).run(DEFAULT_SUPERADMIN_EMAIL, "Platform Super Admin", bcrypt.hashSync(pw, BCRYPT_COST));
    console.log(fromEnv
      ? `[retentia] Super Admin ${DEFAULT_SUPERADMIN_EMAIL} created with SUPERADMIN_PASSWORD; a new password is required at first sign-in.`
      : `[retentia] Super Admin ${DEFAULT_SUPERADMIN_EMAIL} created. One-time password: ${pw} (shown once; a new password is required at first sign-in).`);
  }
  return db;
}

export const BCRYPT_COST = 10;

/**
 * Accounts still on a published password are closed to anyone who read the docs: the password is
 * replaced with a random one-time password and the account must choose its own at the next sign-in.
 * The one-time passwords are written to a file beside the database (never to the log or into Git).
 * Runs once per database (recorded in app_meta); bcrypt is slow on purpose, so not on every start.
 */
function rotatePublishedPasswords(db: Database.Database) {
  if (db.prepare("SELECT 1 FROM app_meta WHERE key = 'published_password_rotation_v2'").get()) return;
  const users = db.prepare("SELECT id, email, password_hash FROM users").all() as { id: number; email: string; password_hash: string }[];
  const lines: string[] = [];
  for (const u of users) {
    if (!PUBLISHED_PASSWORDS.some((p) => bcrypt.compareSync(p, u.password_hash))) continue;
    const once = "Once-" + crypto.randomBytes(9).toString("base64url") + "7!";
    db.prepare("UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?").run(bcrypt.hashSync(once, BCRYPT_COST), u.id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(u.id);
    lines.push(`${u.email}\t${once}`);
  }
  let file = "";
  if (lines.length) {
    file = path.join(DATA_DIR, `one-time-passwords-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`);
    fs.writeFileSync(file, [
      "Accounts that still used a password published in the README or manuals.",
      "Each now has the one-time password below and must choose its own at the next sign-in.",
      "Hand each one over privately, then delete this file.", "", ...lines, "",
    ].join("\n"), { mode: 0o600 });
    console.log(`[retentia] ${lines.length} account(s) used a published password; one-time replacements written to ${file}`);
  }
  db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('published_password_rotation_v2', ?)")
    .run(`${new Date().toISOString()} rotated ${lines.length}${file ? ` -> ${path.basename(file)}` : ""}`);
}

/** Additive migrations for databases created before a column existed. */
function migrate(db: Database.Database) {
  const cols = db.prepare("PRAGMA table_info(sessions)").all() as { name: string }[];
  if (!cols.some((c) => c.name === "last_activity")) {
    db.exec("ALTER TABLE sessions ADD COLUMN last_activity TEXT");
    // pre-existing long-lived sessions are dropped: everyone signs in fresh under the 10-minute policy
    db.exec("DELETE FROM sessions");
  }
  addColumns(db, "users", {
    designation: "TEXT", joining_date: "TEXT", date_of_birth: "TEXT", gender: "TEXT", country: "TEXT", avatar_url: "TEXT",
  });
  addColumns(db, "business_units", {
    parent_bu_id: "INTEGER REFERENCES business_units(id) ON DELETE SET NULL", country: "TEXT", industry_sector: "TEXT",
  });
  db.exec("CREATE INDEX IF NOT EXISTS idx_bu_parent ON business_units(parent_bu_id)");
  // customer Parent / Child account hierarchy (separate from internal business units)
  addColumns(db, "accounts", {
    parent_account_id: "INTEGER REFERENCES accounts(id) ON DELETE SET NULL", child_dimension_type: "TEXT", child_segment_label: "TEXT",
  });
  db.exec("CREATE INDEX IF NOT EXISTS idx_accounts_parent ON accounts(tenant_id, parent_account_id)");
  // security fixes (2026-12-16): forced first-sign-in password change, staged sign-in
  addColumns(db, "users", { must_change_password: "INTEGER NOT NULL DEFAULT 0" });
  addColumns(db, "sessions", { stage: "TEXT" });
  db.exec("CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  db.exec("CREATE TABLE IF NOT EXISTS login_attempts (key TEXT PRIMARY KEY, fails INTEGER NOT NULL, window_start TEXT NOT NULL, locked_until TEXT)");
  rotatePublishedPasswords(db);
  // data retention (OBS-0009); companies already suspended count from now, so nothing is deleted by surprise
  if (!(db.prepare("PRAGMA table_info(tenants)").all() as { name: string }[]).some((c) => c.name === "suspended_at")) {
    addColumns(db, "tenants", { retention_days: "INTEGER", suspended_at: "TEXT" });
    db.exec("UPDATE tenants SET suspended_at = datetime('now') WHERE status = 'suspended'");
  }
  // Super Admin multi-factor sign-in: once, close Super Admin sessions opened before it existed
  addColumns(db, "users", { mfa_secret: "TEXT", mfa_enabled: "INTEGER NOT NULL DEFAULT 0", mfa_last_step: "INTEGER" });
  if (!db.prepare("SELECT 1 FROM app_meta WHERE key = 'superadmin_mfa_v1'").get()) {
    db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE is_super_admin = 1)").run();
    db.prepare("INSERT INTO app_meta (key, value) VALUES ('superadmin_mfa_v1', ?)").run(new Date().toISOString());
  }
  // recommended action per rule (2026-12-17); existing rules start with none
  addColumns(db, "rules", { recommendation: "TEXT NOT NULL DEFAULT ''" });
  // metric categories (2026-12-17): once, the six starter metrics (exact names) get their category; the rest stay Other
  addColumns(db, "metrics", {
    category: "TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('adoption','operational','engagement','sentiment','commercial','other'))",
  });
  if (!db.prepare("SELECT 1 FROM app_meta WHERE key = 'metric_categories_v1'").get()) {
    const set = db.prepare("UPDATE metrics SET category = ? WHERE name = ? AND category = 'other'");
    let n = 0;
    db.transaction(() => {
      for (const [name, cat] of Object.entries(STARTER_METRIC_CATEGORIES)) n += set.run(cat, name).changes;
      db.prepare("INSERT INTO app_meta (key, value) VALUES ('metric_categories_v1', ?)").run(`${new Date().toISOString()} set ${n}`);
    })();
  }
  // alert workflow (2026-12-17): rules that flag Amber/Red raise alerts unless an admin turns it off
  if (!(db.prepare("PRAGMA table_info(rules)").all() as { name: string }[]).some((c) => c.name === "raise_alert")) {
    db.transaction(() => {
      db.exec("ALTER TABLE rules ADD COLUMN raise_alert INTEGER NOT NULL DEFAULT 0");
      db.exec("UPDATE rules SET raise_alert = 1 WHERE flag != 'none'");
    })();
  }
  // score-drop rules (2026-12-17): every existing rule is a metric rule
  addColumns(db, "rules", {
    kind: "TEXT NOT NULL DEFAULT 'metric' CHECK (kind IN ('metric','score_drop'))", drop_points: "INTEGER", lookback_days: "INTEGER",
  });
  db.exec(`CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  rule_id INTEGER REFERENCES rules(id) ON DELETE SET NULL,
  rule_name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'rule' CHECK (kind IN ('rule','score_drop')),
  severity TEXT NOT NULL CHECK (severity IN ('red','yellow','info')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','acknowledged','resolved','suppressed')),
  trigger_summary TEXT NOT NULL DEFAULT '',
  recommendation TEXT NOT NULL DEFAULT '',
  category TEXT,
  opened_at TEXT NOT NULL DEFAULT (datetime('now')),
  acknowledged_at TEXT,
  acknowledged_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TEXT,
  resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolution_type TEXT,
  resolution_notes TEXT,
  suppressed_at TEXT,
  suppressed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  suppression_reason TEXT,
  suppression_notes TEXT,
  suppressed_until TEXT,
  auto_closed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_alerts_tenant_status ON alerts(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_alerts_account ON alerts(account_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_alerts_one_active ON alerts(account_id, rule_id) WHERE status IN ('open','acknowledged');`);
}

/** Category of each starter metric (new companies get them from lib/tenant-setup.ts; older ones by this migration). */
export const STARTER_METRIC_CATEGORIES: Record<string, string> = {
  "Adoption": "adoption", "Days to Renewal": "commercial", "NPS": "sentiment", "Open Escalations": "operational",
  "Customer Sentiment": "sentiment", "Executive Sponsor Engaged": "engagement",
};

/** ALTER TABLE ... ADD COLUMN for each column the table does not have yet (nullable, no default: always safe). */
function addColumns(db: Database.Database, table: string, defs: Record<string, string>) {
  const have = new Set((db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name));
  for (const [col, def] of Object.entries(defs)) if (!have.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
}

export function db(): Database.Database {
  const g = globalThis as G;
  if (!g.__retentiaDb) g.__retentiaDb = init();
  // a hot-reloaded dev server keeps the old handle: make sure migrations ran on it too
  if (g.__retentiaMigratedV !== MIGRATION_VERSION) { migrate(g.__retentiaDb); g.__retentiaMigratedV = MIGRATION_VERSION; }
  return g.__retentiaDb;
}

export function tx<T>(fn: () => T): T {
  return db().transaction(fn)();
}
