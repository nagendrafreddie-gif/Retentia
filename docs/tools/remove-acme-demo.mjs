// Removes the fictional "Acme Cloud Corp" demo tenant created by capture-admin-screenshots.mjs.
// Deletes only the tenant named exactly "Acme Cloud Corp" (cascades to its users, accounts,
// metrics, rules and audit rows) and any leftover users @acmecloud.demo. Nothing else is touched.
// Usage (from the retentia folder): node docs/tools/remove-acme-demo.mjs
import Database from "better-sqlite3";
import path from "node:path";

const db = new Database(process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db"));
db.pragma("foreign_keys = ON");
const run = db.transaction(() => {
  const t = db.prepare("SELECT id FROM tenants WHERE name = 'Acme Cloud Corp'").all();
  for (const { id } of t) {
    db.prepare("UPDATE sessions SET impersonate_tenant_id = NULL WHERE impersonate_tenant_id = ?").run(id);
    db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE tenant_id = ?)").run(id);
    db.prepare("DELETE FROM audit_log WHERE tenant_id = ?").run(id);
    db.prepare("DELETE FROM tenants WHERE id = ?").run(id);
  }
  const u = db.prepare("DELETE FROM users WHERE email LIKE '%@acmecloud.demo' AND is_super_admin = 0").run().changes;
  return { tenants: t.length, strayUsers: u };
});
console.log("Removed", run());
db.close();
