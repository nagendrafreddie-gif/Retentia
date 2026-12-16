// Recovery for a lost authenticator: clears the Super Admin's multi-factor setup so the next sign-in
// shows a new key. Needs shell access to the server (deliberately not possible from the web app).
// Usage: node scripts/reset-superadmin-mfa.mjs [email]
import Database from "better-sqlite3";
import path from "node:path";

const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db");
const email = (process.argv[2] || "").toLowerCase();
const db = new Database(DB_PATH);
const sa = email
  ? db.prepare("SELECT id, email FROM users WHERE is_super_admin = 1 AND lower(email) = ?").get(email)
  : db.prepare("SELECT id, email FROM users WHERE is_super_admin = 1 LIMIT 1").get();
if (!sa) { console.error("No Super Admin found."); process.exit(1); }
db.prepare("UPDATE users SET mfa_secret = NULL, mfa_enabled = 0, mfa_last_step = NULL WHERE id = ?").run(sa.id);
db.prepare("DELETE FROM sessions WHERE user_id = ?").run(sa.id);
db.prepare("INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES ('platform', NULL, ?, ?, 'auth.mfa.reset', 'Authenticator reset from the server console')")
  .run(sa.id, sa.email);
db.close();
console.log(`Multi-factor sign-in reset for ${sa.email}. The next sign-in will show a new setup key.`);
