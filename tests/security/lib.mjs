// Retentia security & reliability test pack: shared helpers.
// Everything runs against a throw-away database on its own port. The app folder and the live
// database (retentia/data/retentia.db) are never written to.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import cryptoMod from "node:crypto";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const APP = path.resolve(HERE, "..", "..");
const require = createRequire(path.join(APP, "package.json"));
export const Database = require("better-sqlite3");
export const bcrypt = require("bcryptjs");
export const XLSX = require("@e965/xlsx");
export const WORK = path.join(os.tmpdir(), "retentia-security-tests");
export const PW = "Audit@2026x";
export const SA_EMAIL = "superadmin@platform.io";
const LIVE_DB = path.join(APP, "data", "retentia.db");

// ---------------------------------------------------------------- server control
let manifest;
function actions() {
  if (manifest) return manifest;
  const raw = JSON.parse(fs.readFileSync(path.join(APP, ".next", "server", "server-reference-manifest.json"), "utf8")).node;
  manifest = {};
  for (const [id, v] of Object.entries(raw)) {
    const page = Object.keys(v.workers)[0].replace(/^app/, "").replace(/\/page$/, "").replace(/\[[^\]]+\]/g, "1") || "/";
    manifest[v.exportedName] = { id, page };
  }
  return manifest;
}

export function freshDbPath(name) {
  fs.mkdirSync(WORK, { recursive: true });
  const p = path.join(WORK, `${name}.db`);
  for (const s of ["", "-wal", "-shm"]) fs.rmSync(p + s, { force: true });
  fs.rmSync(path.join(WORK, "uploads"), { recursive: true, force: true });
  if (path.resolve(p) === path.resolve(LIVE_DB)) throw new Error("refusing to use the live database");
  return p;
}

/** Starts `next start` (the existing production build) on `port` with RETENTIA_DB_PATH = dbPath. */
export async function startServer(dbPath, port, extraEnv = {}) {
  if (path.resolve(dbPath) === path.resolve(LIVE_DB)) throw new Error("refusing to use the live database");
  if (!fs.existsSync(path.join(APP, ".next", "BUILD_ID"))) throw new Error("No production build: run `node node_modules/next/dist/bin/next build` in retentia/ first");
  const env = { ...process.env, ...extraEnv, RETENTIA_DB_PATH: dbPath, NODE_ENV: "production", PORT: String(port) };
  env.PATH = (env.PATH || env.Path || "").split(";").filter((x) => x && x.length < 500).join(";");
  const child = spawn(process.execPath, [path.join(APP, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(port)], { cwd: APP, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error("server did not start:\n" + log)), 30000);
    const iv = setInterval(() => { if (/Ready in/.test(log)) { clearInterval(iv); clearTimeout(t); res(); } }, 100);
    child.on("exit", (c) => { clearInterval(iv); clearTimeout(t); rej(new Error(`server exited ${c}:\n${log}`)); });
  });
  const base = `http://localhost:${port}`;
  return { base, child, log: () => log, stop: () => new Promise((r) => { child.once("exit", r); child.kill(); setTimeout(r, 3000); }) };
}

// ---------------------------------------------------------------- HTTP client
export class Client {
  constructor(base, cookie = null, label = "anonymous") { this.base = base; this.cookie = cookie; this.label = label; }

  static encode(args) {
    const form = new FormData();
    let ref = 1;
    const root = args.map((a) => {
      if (a && a.__fd) {
        const id = ref++;
        for (const [k, v] of Object.entries(a.__fd)) for (const x of Array.isArray(v) ? v : [v]) form.append(`_${id}_${k}`, x);
        return { __ref: `$K${id}` };
      }
      return a === undefined ? "$undefined" : a;
    });
    // React escapes user strings that start with "$" as "$$..." (otherwise "$1" would be read as a reference)
    form.append("0", JSON.stringify(root, (k, v) => (v && typeof v === "object" && v.__ref ? v.__ref : typeof v === "string" && v.startsWith("$") ? "$" + v : v)));
    return form;
  }

  async action(name, args, opts = {}) {
    const a = actions()[name];
    if (!a) throw new Error("unknown server action " + name);
    const headers = { "Next-Action": a.id, Accept: "text/x-component", Origin: opts.origin ?? this.base, ...(opts.headers ?? {}) };
    if (this.cookie) headers.Cookie = this.cookie;
    const t0 = performance.now();
    const res = await fetch(this.base + (opts.page ?? a.page), { method: "POST", headers, body: Client.encode(args), redirect: "manual" });
    const text = await res.text();
    return { status: res.status, ms: performance.now() - t0, redirect: res.headers.get("x-action-redirect")?.replace(/;.*$/, "") ?? null, setCookie: res.headers.getSetCookie(), text, result: parseResult(text) };
  }

  async get(url, headers = {}) {
    const t0 = performance.now();
    const res = await fetch(this.base + url, { headers: { ...(this.cookie ? { Cookie: this.cookie } : {}), ...headers }, redirect: "manual" });
    const body = Buffer.from(await res.arrayBuffer());
    return { status: res.status, ms: performance.now() - t0, location: res.headers.get("location"), headers: res.headers, body, text: body.toString("utf8") };
  }

  /**
   * Signs in like a person would, finishing any step the app asks for first:
   * - "/set-password" (new account, admin reset): picks a fresh policy-compliant password and remembers it
   * - "/mfa" (Super Admin): enrols an authenticator on first use, then enters the current code
   */
  static async login(base, email, password) {
    const key = email.toLowerCase();
    password ??= PASSWORDS.get(key) ?? PW;
    const c = new Client(base);
    const r = await c.action("loginAction", [null, fd({ email, password })], { page: "/login" });
    const sc = r.setCookie.map((x) => x.split(";")[0]).find((x) => x.startsWith("retentia_session="));
    if (!sc) throw new Error(`login failed for ${email}: ${JSON.stringify(r.result)}`);
    const me = new Client(base, `${sc}; retentia_signed_in=1`, email);
    let next = r.result?.redirectTo;
    if (next === "/set-password") {
      const fresh = `Audit@${Date.now()}x${++pwCounter}`;
      const s = await me.action("setNewPasswordAction", [null, fd({ next: fresh, confirm: fresh })], { page: "/set-password" });
      if (!s.result?.redirectTo) throw new Error(`set-password failed for ${email}: ${JSON.stringify(s.result)}`);
      PASSWORDS.set(key, fresh);
      next = s.result.redirectTo;
    } else PASSWORDS.set(key, password);
    if (next === "/mfa") await completeMfa(me, key);
    return me;
  }
}
/** current password of every account the tests have signed in with (first sign-in replaces the given one) */
export const PASSWORDS = new Map();
let pwCounter = 0;
/** Super Admin TOTP secrets enrolled by the tests, by e-mail */
export const MFA_SECRETS = new Map();
async function completeMfa(me, key) {
  if (!MFA_SECRETS.has(key)) {
    const page = await me.get("/mfa");
    const secret = /data-mfa-secret="([A-Z2-7]+)"/.exec(page.text)?.[1];
    if (!secret) throw new Error(`no MFA enrolment secret shown for ${key}`);
    MFA_SECRETS.set(key, secret);
  }
  // each code works once and the server allows at most one 30-second window ahead: wait if we ran out
  const used = MFA_USED.get(key) ?? -1;
  const wait = (used + 1 - 1) * 30000 - Date.now() + 200; // when step used+1 is no more than one window ahead
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const code = totp(MFA_SECRETS.get(key), Date.now(), used);
  const r = await me.action("verifyMfaAction", [null, fd({ code: code.code })], { page: "/mfa" });
  if (!r.result?.redirectTo) throw new Error(`MFA failed for ${key}: ${JSON.stringify(r.result)}`);
  MFA_USED.set(key, code.step);
}
export const MFA_USED = new Map();

/** RFC 6238 TOTP (SHA-1, 30 s, 6 digits). A code is accepted once, so after `usedStep` use the next window. */
export function totp(secretB32, now = Date.now(), usedStep = -1) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const ch of secretB32.replace(/=+$/, "")) bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  let step = Math.floor(now / 30000);
  if (step <= usedStep) step = usedStep + 1; // the server accepts one window ahead for clock drift
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = cryptoMod.createHmac("sha1", key).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h.readUInt32BE(o) & 0x7fffffff) % 1e6).toString().padStart(6, "0");
  return { code: n, step };
}

/** Test reset: give every account the shared test password again (no forced change), forget remembered ones. */
export function resetPasswords(dbPath) {
  const d = new Database(dbPath);
  d.prepare("UPDATE users SET password_hash = ?, must_change_password = 0").run(bcrypt.hashSync(PW, 10));
  d.prepare("DELETE FROM sessions").run();
  d.close();
  PASSWORDS.clear();
}
export const fd = (o) => ({ __fd: o });

function parseResult(t) {
  const rows = t.split("\n").filter(Boolean);
  const map = new Map(rows.map((r) => { const i = r.indexOf(":"); return [r.slice(0, i), r.slice(i + 1)]; }));
  try {
    const root = JSON.parse(map.get("0"));
    if (root && typeof root.a === "string" && root.a.startsWith("$@")) { const v = map.get(root.a.slice(2)); return v === undefined ? null : JSON.parse(v); }
  } catch { /* not an action payload */ }
  return null;
}

export function xlsxRows(buf, sheet) {
  const wb = XLSX.read(buf);
  return XLSX.utils.sheet_to_json(wb.Sheets[sheet ?? wb.SheetNames[0]]);
}

// ---------------------------------------------------------------- results
export class Suite {
  constructor(name) { this.name = name; this.rows = []; this.t0 = Date.now(); }
  check(area, test, pass, evidence = "") {
    const row = { suite: this.name, area, test, pass: !!pass, evidence: typeof evidence === "string" ? evidence : JSON.stringify(evidence) };
    this.rows.push(row);
    console.log(`${row.pass ? "PASS" : "FAIL"}  [${area}] ${test}${row.evidence ? "\n        -> " + row.evidence.slice(0, 400) : ""}`);
    return row.pass;
  }
  /** a known weakness we measure and report rather than assert (counts as a finding, not a failure of the harness) */
  finding(area, test, ok, evidence) { return this.check(area, test, ok, evidence); }
  save() {
    fs.mkdirSync(path.join(HERE, "results"), { recursive: true });
    const failed = this.rows.filter((r) => !r.pass).length;
    fs.writeFileSync(path.join(HERE, "results", `${this.name}.json`), JSON.stringify({ suite: this.name, ran: new Date().toISOString(), seconds: (Date.now() - this.t0) / 1000, total: this.rows.length, failed, rows: this.rows }, null, 1));
    console.log(`\n== ${this.name}: ${this.rows.length} checks, ${this.rows.length - failed} passed, ${failed} failed (${((Date.now() - this.t0) / 1000).toFixed(1)} s) ==\n`);
    return failed;
  }
}

/** sha256 of every row a tenant owns (and its users), to prove "nothing changed" */
export function fingerprint(dbPath, tenantId) {
  const d = new Database(dbPath, { readonly: true });
  const parts = [];
  for (const t of ["users", "accounts", "metrics", "metric_values", "rules", "business_units", "roles", "user_bu_grants", "user_account_grants", "score_history", "alerts"]) {
    parts.push(t + JSON.stringify(d.prepare(`SELECT * FROM ${t} WHERE tenant_id = ? ORDER BY rowid`).all(tenantId)));
  }
  parts.push(JSON.stringify(d.prepare("SELECT * FROM tenants WHERE id = ?").get(tenantId)));
  const auditCount = d.prepare("SELECT COUNT(*) n FROM audit_log WHERE tenant_id = ?").get(tenantId).n;
  d.close();
  return { hash: require("node:crypto").createHash("sha256").update(parts.join("|")).digest("hex"), auditCount };
}

export function q(dbPath, sql, ...p) {
  const d = new Database(dbPath, { readonly: true });
  try { return d.prepare(sql).all(...p); } finally { d.close(); }
}
