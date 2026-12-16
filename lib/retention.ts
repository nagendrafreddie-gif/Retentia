import "server-only";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { DATA_DIR, db } from "./db";

/**
 * OBS-0009: data retention for companies.
 * - At onboarding (and on the company page) the Super Admin sets how many days a company may stay
 *   suspended before its data is deleted (`retention_days`, per the client's agreement; blank = kept
 *   until deleted by hand).
 * - Suspending records `suspended_at`; reactivating clears it.
 * - Every deletion, automatic or "delete now", first takes a verified backup of the whole database
 *   (scripts/backup.mjs) into data/archives/<company>-<time>/, plus deleted-data.json listing what
 *   was removed. If the backup fails, nothing is deleted.
 * - Then the company and all its data go: users, sessions, accounts, metrics, rules, history, its
 *   company audit log, and its users' uploaded photos. One platform audit entry (not tied to the
 *   company, so it survives) records who, when, why and where the archive is.
 */

export const ARCHIVE_DIR = path.join(DATA_DIR, "archives");
/** tables that hold a company's data (all have tenant_id), for the list of what was deleted */
const TENANT_TABLES = [
  "users", "roles", "business_units", "accounts", "metrics", "metric_values", "rules", "score_history",
  "user_bu_grants", "user_account_grants", "audit_log",
] as const;

export interface PurgeResult { ok: true; archive: string; counts: Record<string, number> }
export interface PurgeError { ok: false; error: string }

const stamp = () => new Date().toISOString().replace(/[:.]/g, "-");
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "company";

/** Date (ISO) when a suspended company's data is due for deletion, or null. */
export function deletionDue(t: { status: string; suspended_at: string | null; retention_days: number | null }): string | null {
  if (t.status !== "suspended" || !t.suspended_at || t.retention_days == null) return null;
  const at = Date.parse(t.suspended_at.includes("T") ? t.suspended_at : t.suspended_at.replace(" ", "T") + "Z");
  return new Date(at + t.retention_days * 864e5).toISOString();
}

/**
 * A verified backup of the whole database (and uploads) into data/archives/<label>-<time>/ before
 * anything is deleted. Callers must not delete when this returns ok: false.
 */
export function backupBeforeDeletion(label: string): { ok: true; archive: string; folder: string } | PurgeError {
  const archive = path.join(ARCHIVE_DIR, `${label}-${stamp()}`);
  const dbPath = (db() as unknown as { name: string }).name;
  const run = spawnSync(process.execPath, [path.join(process.cwd(), "scripts", "backup.mjs")], {
    cwd: process.cwd(), encoding: "utf8", timeout: 10 * 60_000,
    env: { ...process.env, RETENTIA_DB_PATH: dbPath, RETENTIA_BACKUP_DIR: archive, RETENTIA_BACKUP_KEEP: "1", RETENTIA_BACKUP_COPY_TO: process.env.RETENTIA_BACKUP_COPY_TO ?? "" },
  });
  let folder: string | undefined;
  try { folder = fs.readdirSync(archive).find((n) => n.startsWith("backup-")); } catch { /* no folder = failed */ }
  if (run.status !== 0 || !folder) {
    return { ok: false, error: `Nothing was deleted: the backup before deletion failed. ${(run.stderr || run.stdout || "").trim().slice(-300)}` };
  }
  return { ok: true, archive, folder };
}

/** Removes a deleted user's uploaded photo(s). */
export function removeUserUploads(userIds: number[]) {
  const avatars = path.join(DATA_DIR, "uploads", "avatars");
  if (!fs.existsSync(avatars) || !userIds.length) return;
  const prefixes = userIds.map((id) => `u${id}-`);
  for (const f of fs.readdirSync(avatars)) if (prefixes.some((p) => f.startsWith(p))) fs.rmSync(path.join(avatars, f), { force: true });
}

/** Back up, then delete one company and everything in it. */
export function purgeTenant(
  tenantId: number,
  actor: { id: number | null; email: string },
  reason: "retention" | "manual",
): PurgeResult | PurgeError {
  const d = db();
  const t = d.prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId) as { id: number; name: string; slug: string } | undefined;
  if (!t) return { ok: false, error: "Company not found." };

  // 1. what is about to be deleted (kept with the archive; the basis for a destruction certificate later)
  const counts: Record<string, number> = {};
  for (const tb of TENANT_TABLES) counts[tb] = (d.prepare(`SELECT COUNT(*) n FROM ${tb} WHERE tenant_id = ?`).get(tenantId) as { n: number }).n;
  const users = d.prepare("SELECT id, name, email, status FROM users WHERE tenant_id = ? ORDER BY id").all(tenantId) as { id: number; name: string; email: string; status: string }[];
  const accounts = d.prepare("SELECT name FROM accounts WHERE tenant_id = ? ORDER BY name").all(tenantId) as { name: string }[];

  // 2. verified backup first; no backup, no deletion
  const b = backupBeforeDeletion(slugOf(t.name));
  if (!b.ok) return b;
  const { archive, folder: backupFolder } = b;
  const when = new Date().toISOString();
  fs.writeFileSync(path.join(archive, "deleted-data.json"), JSON.stringify({
    company: { id: t.id, name: t.name, slug: t.slug }, deleted_at: when, deleted_by: actor.email, reason,
    backup: backupFolder, rows_deleted: counts, users, accounts: accounts.map((a) => a.name),
  }, null, 1));

  // 3. delete (foreign keys cascade from tenants to every tenant table and from users to sessions)
  d.transaction(() => {
    d.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE tenant_id = ?)").run(tenantId);
    d.prepare("UPDATE sessions SET impersonate_tenant_id = NULL WHERE impersonate_tenant_id = ?").run(tenantId);
    d.prepare("DELETE FROM tenants WHERE id = ?").run(tenantId);
    d.prepare(
      "INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES ('platform', NULL, ?, ?, ?, ?)"
    ).run(actor.id, actor.email, reason === "retention" ? "tenant.purge.retention" : "tenant.purge.manual", JSON.stringify({
      company: t.name, users: users.length, accounts: accounts.length, rows: counts, archive: path.relative(DATA_DIR, archive),
    }));
  })();

  // 4. the deleted users' uploaded photos
  removeUserUploads(users.map((u) => u.id));
  return { ok: true, archive, counts };
}

/** Deletes every suspended company whose retention period has passed. Returns how many. */
export function runRetention(now = Date.now()): { purged: string[]; failed: string[] } {
  const due = (db().prepare("SELECT id, name, status, suspended_at, retention_days FROM tenants WHERE status = 'suspended'").all() as
    { id: number; name: string; status: string; suspended_at: string | null; retention_days: number | null }[])
    .filter((t) => { const at = deletionDue(t); return at != null && Date.parse(at) <= now; });
  const purged: string[] = [], failed: string[] = [];
  for (const t of due) {
    const r = purgeTenant(t.id, { id: null, email: "system (retention schedule)" }, "retention");
    (r.ok ? purged : failed).push(t.name);
    if (!r.ok) {
      db().prepare("INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES ('platform', ?, NULL, ?, 'tenant.purge.failed', ?)")
        .run(t.id, "system (retention schedule)", r.error);
    }
  }
  return { purged, failed };
}
