// OBS-0001: get the Super Admin back in. Runs on the server itself (deliberately impossible from the web).
//
//   node scripts/recover-superadmin.mjs unlock          locked out after wrong passwords: lift the lock now
//   node scripts/recover-superadmin.mjs password        forgot the password: lift any lock + new one-time password
//   node scripts/recover-superadmin.mjs authenticator   lost the phone / authenticator app: lift any lock + new authenticator set-up
//   node scripts/recover-superadmin.mjs all             password and authenticator together
//   add an e-mail at the end if there is more than one Super Admin
//
// Every run signs the Super Admin out everywhere and is written to the Platform Audit Log.
// For non-technical use, run scripts/recover-superadmin.ps1 instead (it asks the questions).
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import path from "node:path";

const BCRYPT_COST = 10; // same as lib/db.ts
const MODES = ["unlock", "password", "authenticator", "all"];
const mode = (process.argv[2] || "").toLowerCase();
const email = (process.argv[3] || "").toLowerCase();
if (!MODES.includes(mode)) {
  console.error(`Choose what to do: ${MODES.join(" | ")}   (see the top of this file)`);
  process.exit(2);
}

const DB_PATH = process.env.RETENTIA_DB_PATH || path.join(process.cwd(), "data", "retentia.db");
const db = new Database(DB_PATH, { fileMustExist: true });
db.pragma("busy_timeout = 5000");
const admins = db.prepare("SELECT id, email FROM users WHERE is_super_admin = 1 ORDER BY id").all();
const sa = email ? admins.find((a) => a.email.toLowerCase() === email) : admins.length === 1 ? admins[0] : null;
if (!sa) {
  console.error(admins.length > 1 && !email
    ? `There is more than one Super Admin; add the e-mail: ${admins.map((a) => a.email).join(", ")}`
    : "No Super Admin found with that e-mail.");
  process.exit(1);
}

const log = db.prepare("INSERT INTO audit_log (scope, tenant_id, actor_id, actor_email, action, details) VALUES ('platform', NULL, ?, ?, ?, ?)");
const out = [];
let oneTime = null;

db.transaction(() => {
  // 1. lift the sign-in lock on this e-mail (wrong-password lock-out lasts 15 minutes otherwise)
  const lock = db.prepare("DELETE FROM login_attempts WHERE key = ?").run(`email:${sa.email.toLowerCase()}`);
  // and any address-wide lock (20 wrong tries from one computer), which would block the Super Admin too
  const ipLocks = db.prepare("DELETE FROM login_attempts WHERE key LIKE 'ip:%'").run();
  out.push(lock.changes || ipLocks.changes ? "Sign-in lock lifted." : "There was no sign-in lock on this account.");

  if (mode === "password" || mode === "all") {
    oneTime = "Reset-" + crypto.randomBytes(6).toString("base64url") + "7!";
    db.prepare("UPDATE users SET password_hash = ?, must_change_password = 1, status = 'active' WHERE id = ?")
      .run(bcrypt.hashSync(oneTime, BCRYPT_COST), sa.id);
    out.push("New one-time password set; you will be asked to choose your own at sign-in.");
  }
  if (mode === "authenticator" || mode === "all") {
    db.prepare("UPDATE users SET mfa_secret = NULL, mfa_enabled = 0, mfa_last_step = NULL WHERE id = ?").run(sa.id);
    out.push("Authenticator removed; the next sign-in shows a new setup key to add to your authenticator app.");
  }
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(sa.id);
  log.run(sa.id, sa.email, `auth.recovery.${mode}`, `Super Admin recovery from the server console: ${out.join(" ")}`);
})();
db.close();

console.log(`\nSuper Admin: ${sa.email}`);
for (const line of out) console.log("  - " + line);
if (oneTime) console.log(`\n  One-time password:  ${oneTime}\n  (shown once and not saved anywhere: copy it now)`);
console.log("\nOpen the sign-in page and sign in now.\n");
