import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";

const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db");
/** folder holding the database; uploaded files live beside it (e.g. uploads/avatars) */
export const DATA_DIR = path.dirname(DB_PATH);

export const DEFAULT_SUPERADMIN_EMAIL = "superadmin@platform.io";
export const DEFAULT_SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD || "ChangeMe@2026";

/** bump when migrate() gains steps, so a hot-reloaded dev server re-runs it on its cached handle */
const MIGRATION_VERSION = 3;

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
    db.prepare(
      "INSERT INTO users (tenant_id, email, name, password_hash, is_super_admin) VALUES (NULL, ?, ?, ?, 1)"
    ).run(DEFAULT_SUPERADMIN_EMAIL, "Platform Super Admin", bcrypt.hashSync(DEFAULT_SUPERADMIN_PASSWORD, 10));
  }
  return db;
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
}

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
