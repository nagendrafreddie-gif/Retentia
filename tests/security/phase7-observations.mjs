// PHASE 7: proof for each fix made from Nick's hands-on observation tracker (docs/observations).
// One section per observation ID. Runs on the same scratch database and server as phases 1-4 and 6.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { APP, Client, Database, fd, fingerprint, MFA_SECRETS, PW, MFA_USED, PASSWORDS, q, SA_EMAIL, Suite } from "./lib.mjs";

const require = createRequire(import.meta.url);

export async function phase7(base, dbPath, S) {
  const t = new Suite("phase7-observations");
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const sessions = new Map();
  /** a browser page signed in as `email` (null = signed out) */
  const page = async (email) => {
    const ctx = await browser.newContext();
    if (email) {
      if (!sessions.has(email)) sessions.set(email, await Client.login(base, email));
      const host = new URL(base).hostname;
      await ctx.addCookies(sessions.get(email).cookie.split("; ").map((kv) => {
        const [name, ...v] = kv.split("=");
        return { name, value: v.join("="), domain: host, path: "/" };
      }));
    }
    return ctx.newPage();
  };
  try {
    await obs0006Required(t, base, S, page);
    await obs0014AutoFilters(t, base, S, page);
    await obs0007EditAdmin(t, base, dbPath, S);
    await obs0009Retention(t, base, dbPath, S);
    await obs0007PlanTiers(t, base, dbPath, page);
    await obs0008DeleteUser(t, base, dbPath, S, page);
    await obs0007BulkReassign(t, base, dbPath, S, page);
    await obs0413ResetLiftsLock(t, base, dbPath, S);
    await obs0413Unlock(t, base, dbPath, S, page);
    await obs0001Recovery(t, base, dbPath); // last: it changes the Super Admin's password and authenticator
  } finally {
    await browser.close();
  }
  return t.save();
}

// ---------------------------------------------------------------- OBS-0006: * on mandatory fields
async function obs0006Required(t, base, S, page) {
  const A = "OBS-0006 required *";
  /** label text -> does it show the red * (the ::after content) */
  const marks = async (p) => p.$$eval("label", (ls) => ls.map((l) => ({
    text: l.textContent.trim(),
    star: getComputedStyle(l, "::after").content.includes("*"),
  })));
  const starOf = (list, text) => list.find((x) => x.text.startsWith(text))?.star;

  let p = await page(null);
  await p.goto(base + "/login");
  let m = await marks(p);
  t.check(A, "sign-in page: Email and Password are marked *", starOf(m, "Email") === true && starOf(m, "Password") === true, m);

  p = await page(SA_EMAIL);
  await p.goto(base + "/platform");
  m = await marks(p);
  t.check(A, "onboard company: Company name, Seat limit, Company Admin name and email are marked *",
    ["Company name", "Seat limit", "Company Admin name", "Company Admin email"].every((x) => starOf(m, x) === true), m);
  t.check(A, "onboard company: optional fields (Plan tier, Initial password) carry no *",
    starOf(m, "Plan tier") === false && starOf(m, "Initial password") === false, m);

  await p.goto(`${base}/platform/tenants/${S.victim.tenantId}`);
  m = await marks(p);
  t.check(A, "company profile: Company name and Seat limit are required and marked *",
    starOf(m, "Company name") === true && starOf(m, "Seat limit") === true, m);

  p = await page(S.victim.emails.admin);
  await p.goto(base + "/w/admin/users");
  m = await marks(p);
  t.check(A, "add user: Name and Email marked *, Role is not", starOf(m, "Name") === true && starOf(m, "Email") === true && starOf(m, "Role") === false, m);
  await p.goto(base + "/w/admin/settings");
  m = await marks(p);
  t.check(A, "scoring settings: every number the server insists on is marked *",
    ["Upcoming renewal window", "Manual field is stale", "Starting base score", "Green at or above", "Amber at or above"].every((x) => starOf(m, x) === true), m);
  await p.goto(base + "/w/admin/rules");
  m = await marks(p);
  t.check(A, "rule builder: Rule name and Points marked *", starOf(m, "Rule name") === true && starOf(m, "Points") === true, m);
  // the browser itself now stops an empty required field instead of the server silently keeping the old value
  const userId = S.victim.users?.csm1 ?? null;
  if (userId) {
    await p.goto(`${base}/w/admin/users/${userId}`);
    const blocked = await p.evaluate(() => {
      const i = document.querySelector('input[name="name"]');
      i.value = "";
      return !i.form.checkValidity();
    });
    t.check(A, "edit user: clearing the Name is stopped by the browser", blocked);
  }
}

// ---------------------------------------------------------------- OBS-0014: filters apply themselves, Clear resets
async function obs0014AutoFilters(t, base, S, page) {
  const A = "OBS-0014 auto filters";
  const noApplyButton = (p) => p.evaluate(() => ![...document.querySelectorAll("form[role=search] button")]
    .some((b) => /^(filter|apply|search)$/i.test(b.textContent.trim()) && b.offsetParent !== null));
  const waitUrl = (p, re) => p.waitForURL(re, { timeout: 5000 }).then(() => true, () => false);

  // Platform Audit Log: picking a company filters at once
  let p = await page(SA_EMAIL);
  await p.goto(base + "/platform/audit");
  t.check(A, "platform audit: no Filter button to click", await noApplyButton(p));
  t.check(A, "platform audit: no Clear button while nothing is filtered", (await p.getByRole("button", { name: "Clear" }).count()) === 0);
  await p.getByLabel("Company").selectOption(String(S.victim.tenantId));
  const filtered = await waitUrl(p, new RegExp(`tenant=${S.victim.tenantId}`));
  await p.waitForLoadState("networkidle");
  const companies = await p.$$eval("table tbody tr", (rs) => rs.map((r) => r.textContent));
  t.check(A, "platform audit: choosing a company filters immediately (URL and rows)",
    filtered && companies.length > 0 && companies.every((x) => x.includes(S.victim.name) || !x.includes(S.attacker.name)), { url: p.url(), rows: companies.length });
  await p.getByRole("button", { name: "Clear" }).click();
  const cleared = await waitUrl(p, /\/platform\/audit$/);
  t.check(A, "platform audit: Clear removes the filter and resets the dropdown",
    cleared && (await p.getByLabel("Company").inputValue()) === "", p.url());

  // Accounts: dropdown applies at once, search applies after a short pause, Clear resets everything
  p = await page(S.victim.emails.admin);
  await p.goto(base + "/w/accounts");
  t.check(A, "accounts: no Filter button to click", await noApplyButton(p));
  await p.getByLabel("Health status").selectOption("red");
  t.check(A, "accounts: choosing a status filters immediately", await waitUrl(p, /status=red/), p.url());
  const name = S.victim.accountNames?.[0] ?? "";
  const word = name.split(" ")[0] || "a";
  await p.getByLabel("Search account").fill(word);
  t.check(A, "accounts: typing in search filters after a short pause, keeping the status filter",
    await waitUrl(p, new RegExp(`(?=.*status=red)(?=.*q=${encodeURIComponent(word)})`)), p.url());
  t.check(A, "accounts: the search box keeps focus while results update",
    await p.evaluate(() => document.activeElement?.getAttribute("name") === "q"));
  await p.getByRole("button", { name: "Clear" }).click();
  const accCleared = await waitUrl(p, /\/w\/accounts$/);
  t.check(A, "accounts: Clear resets search and dropdowns",
    accCleared && (await p.getByLabel("Search account").inputValue()) === "" && (await p.getByLabel("Health status").inputValue()) === "", p.url());

  // Dashboard and Company Audit Log use the same bar
  await p.goto(base + "/w/dashboard");
  const bu = await p.$$eval("#dash-bu option", (os) => os.map((o) => o.value).find((v) => /^\d+$/.test(v)));
  if (bu) {
    await p.selectOption("#dash-bu", bu);
    t.check(A, "dashboard: choosing a business unit applies at once", await waitUrl(p, new RegExp(`bu=${bu}`)), p.url());
  }
  t.check(A, "dashboard: no Apply button to click", await noApplyButton(p));
  await p.goto(base + "/w/admin/audit");
  await p.getByLabel("Search action, details or user").fill("user");
  t.check(A, "company audit: typing filters without a Search button", await waitUrl(p, /q=user/) && (await noApplyButton(p)), p.url());
}

// ---------------------------------------------------------------- OBS-0001: Super Admin recovery from the server console
async function obs0001Recovery(t, base, dbPath) {
  const A = "OBS-0001 Super Admin recovery";
  const key = SA_EMAIL.toLowerCase();
  const recover = (mode, ...extra) => spawnSync(process.execPath, [path.join(APP, "scripts", "recover-superadmin.mjs"), mode, ...extra],
    { cwd: APP, env: { ...process.env, RETENTIA_DB_PATH: dbPath }, encoding: "utf8" });
  const tryLogin = (password) => new Client(base).action("loginAction", [null, fd({ email: SA_EMAIL, password })], { page: "/login" });
  const loginOk = (r) => r.setCookie.some((c) => c.startsWith("retentia_session="));

  // lock the Super Admin out with five wrong passwords
  const before = await Client.login(base, SA_EMAIL);
  for (let i = 0; i < 5; i++) await tryLogin("Wrong-password-1!");
  let r = await tryLogin(PASSWORDS.get(key));
  t.check(A, "setup: after 5 wrong passwords the right one is refused (locked)", !loginOk(r) && /paused/i.test(JSON.stringify(r.result)), r.result);

  // 1 unlock
  let run = recover("unlock");
  r = await tryLogin(PASSWORDS.get(key));
  t.check(A, "unlock: lifts the lock at once and the normal password works again", run.status === 0 && loginOk(r), run.stdout.trim());
  t.check(A, "unlock: signs the Super Admin out everywhere", (await before.get("/platform")).status !== 200);

  // 2 forgotten password
  run = recover("password");
  const once = /One-time password:\s+(\S+)/.exec(run.stdout)?.[1];
  const oldPw = PASSWORDS.get(key);
  t.check(A, "password: prints a policy-compliant one-time password", run.status === 0 && /^Reset-.{8}7!$/.test(once ?? ""), once ? "printed" : run.stdout + run.stderr);
  t.check(A, "password: the old password no longer works", !loginOk(await tryLogin(oldPw)));
  let ok = false;
  try { await Client.login(base, SA_EMAIL, once); ok = PASSWORDS.get(key) !== once; } catch (e) { ok = String(e); }
  t.check(A, "password: the one-time password signs in and forces a new password of your own", ok === true, ok);
  t.check(A, "password: the one-time password is not stored anywhere in plain text",
    !JSON.stringify(q(dbPath, "SELECT * FROM users WHERE lower(email) = ?", key)).includes(once) &&
    !JSON.stringify(q(dbPath, "SELECT details FROM audit_log WHERE action LIKE 'auth.recovery.%'")).includes(once));

  // 3 lost authenticator
  run = recover("authenticator");
  const [u] = q(dbPath, "SELECT mfa_enabled, mfa_secret FROM users WHERE lower(email) = ?", key);
  t.check(A, "authenticator: removes the old authenticator", run.status === 0 && u.mfa_enabled === 0 && u.mfa_secret === null, u);
  MFA_SECRETS.delete(key); MFA_USED.delete(key);
  const fresh = await Client.login(base, SA_EMAIL).then((c) => c, (e) => e);
  t.check(A, "authenticator: the next sign-in shows a new setup key and enrolment completes",
    fresh instanceof Client && (await fresh.get("/platform")).status === 200 && q(dbPath, "SELECT mfa_enabled FROM users WHERE lower(email) = ?", key)[0].mfa_enabled === 1);

  // safety rails
  run = recover("nonsense");
  t.check(A, "a wrong choice changes nothing and explains the options", run.status !== 0 && /unlock \| password/.test(run.stderr));
  run = recover("unlock", "nobody@example.com");
  t.check(A, "an e-mail that is not a Super Admin is refused", run.status === 1);
  const logged = q(dbPath, "SELECT action FROM audit_log WHERE action LIKE 'auth.recovery.%' ORDER BY id").map((x) => x.action);
  t.check(A, "every recovery is in the Platform Audit Log", ["auth.recovery.unlock", "auth.recovery.password", "auth.recovery.authenticator"].every((a) => logged.includes(a)), logged);
}

// ---------------------------------------------------------------- OBS-0007 (part): edit a Company Admin's name and email
async function obs0007EditAdmin(t, base, dbPath, S) {
  const A = "OBS-0007 edit Company Admin";
  const T = S.victim.tenantId;
  const sa = await Client.login(base, SA_EMAIL);
  const made = await sa.action("createCompanyAdminAction", [T, null, fd({ name: "Edit Me", email: "edit.me@brightwave.demo" })], { page: `/platform/tenants/${T}` });
  const temp = /temporary password: (\S+)/.exec(made.result?.ok ?? "")?.[1];
  const id = q(dbPath, "SELECT id FROM users WHERE email = 'edit.me@brightwave.demo'")[0]?.id;
  if (!id || !temp) return t.check(A, "setup: create a Company Admin to edit", false, made.result);
  const page = await sa.get(`/platform/tenants/${T}`);
  t.check(A, "the Company Admins table offers an Edit form with name and sign-in email", page.text.includes(`adm-name-${id}`) && page.text.includes(`adm-email-${id}`));

  const them = await Client.login(base, "edit.me@brightwave.demo", temp);
  const edit = (args, who = sa, tenant = T, user = id) => who.action("platformUpdateUserAction", [tenant, user, null, fd(args)], { page: `/platform/tenants/${tenant}` });
  let r = await edit({ name: "Edited Name", email: "Edited.Admin@Brightwave.demo" });
  const [row] = q(dbPath, "SELECT name, email FROM users WHERE id = ?", id);
  t.check(A, "the Super Admin can change the name and sign-in email (stored in lower case)", !!r.result?.ok && row.name === "Edited Name" && row.email === "edited.admin@brightwave.demo", { r: r.result, row });
  const log = q(dbPath, "SELECT details FROM audit_log WHERE action = 'company_admin.update' ORDER BY id DESC LIMIT 1")[0]?.details ?? "";
  t.check(A, "the change is in the Platform Audit Log with before and after", log.includes("edit.me@brightwave.demo") && log.includes("edited.admin@brightwave.demo"), log);
  t.check(A, "a new email signs the person out of their old session", (await them.get("/w")).status !== 200);
  let ok = true;
  try { await Client.login(base, "edited.admin@brightwave.demo", PASSWORDS.get("edit.me@brightwave.demo")); } catch (e) { ok = String(e); }
  t.check(A, "they sign in with the new email and their own password", ok === true, ok);

  r = await edit({ name: "X", email: S.attacker.emails.admin });
  t.check(A, "an email already used by someone else is refused", /already used/.test(r.result?.error ?? ""), r.result);
  r = await edit({ name: "", email: "x@y.demo" });
  t.check(A, "a blank name is refused", !!r.result?.error, r.result);
  r = await edit({ name: "X", email: "not-an-email" });
  t.check(A, "an invalid email is refused", !!r.result?.error, r.result);
  const otherUser = S.attacker.users.admin;
  const beforeOther = q(dbPath, "SELECT name, email FROM users WHERE id = ?", otherUser)[0];
  r = await edit({ name: "Hijack", email: "hijack@x.demo" }, sa, T, otherUser);
  t.check(A, "a user from another company cannot be edited through this company's page",
    !!r.result?.error && JSON.stringify(q(dbPath, "SELECT name, email FROM users WHERE id = ?", otherUser)[0]) === JSON.stringify(beforeOther), r.result);
  const admin = await Client.login(base, S.victim.emails.admin);
  r = await edit({ name: "By Company Admin", email: "cadmin@x.demo" }, admin);
  t.check(A, "a Company Admin cannot use the Super Admin's edit", q(dbPath, "SELECT name FROM users WHERE id = ?", id)[0].name === "Edited Name", r.status);
}

// ---------------------------------------------------------------- OBS-0009: retention days, backup before deletion, delete now
async function obs0009Retention(t, base, dbPath, S) {
  const A = "OBS-0009 retention";
  const dataDir = path.dirname(dbPath);
  const archives = path.join(dataDir, "archives");
  fs.rmSync(archives, { recursive: true, force: true });
  const rw = (fn) => { const d = new Database(dbPath); try { return fn(d); } finally { d.close(); } };
  const sa = await Client.login(base, SA_EMAIL);
  const create = (name, retention, email) => sa.action("createTenantAction", [null, fd({ name, plan_tier: "Starter", seat_limit: "5", retention_days: retention, admin_name: "Admin " + name, admin_email: email })], { page: "/platform" });
  const tenantId = (name) => q(dbPath, "SELECT id FROM tenants WHERE name = ?", name)[0]?.id;
  const tenant = (id) => q(dbPath, "SELECT * FROM tenants WHERE id = ?", id)[0];

  // onboarding and company profile
  let r = await create("Retain Co", "45", "admin@retain.demo");
  const R = tenantId("Retain Co");
  t.check(A, "onboarding stores the agreed delete-after days", !!r.result?.ok && tenant(R)?.retention_days === 45, r.result);
  for (const bad of ["0", "abc", "5000"]) {
    r = await create("Bad Retain " + bad, bad, `bad${bad}@retain.demo`);
    t.check(A, `onboarding refuses delete-after days "${bad}"`, !!r.result?.error && !tenantId("Bad Retain " + bad), r.result);
  }
  const upd = (id, v) => sa.action("updateTenantAction", [id, null, fd({ name: tenant(id).name, plan_tier: "Starter", seat_limit: "5", retention_days: v })], { page: `/platform/tenants/${id}` });
  await upd(R, "30");
  const a1 = tenant(R).retention_days;
  await upd(R, "");
  t.check(A, "company profile changes the period; blank means keep until deleted by hand", a1 === 30 && tenant(R).retention_days === null);
  await upd(R, "30");

  // suspension starts the clock, reactivation stops it
  const status = (id, s) => sa.action("setTenantStatusAction", [id, s], { page: `/platform/tenants/${id}` });
  await status(R, "suspended");
  const susp = tenant(R).suspended_at;
  const page = await sa.get(`/platform/tenants/${R}`);
  t.check(A, "suspending records the date and the company page shows when the data will be deleted", !!susp && /deleted on/.test(page.text), susp);
  await status(R, "active");
  t.check(A, "reactivating stops the clock", tenant(R).suspended_at === null);

  // automatic deletion when the period has passed (server checks every 10 s in tests, hourly in real use)
  await create("Expired Co", "30", "admin@expired.demo");
  await create("Not Yet Co", "30", "admin@notyet.demo");
  const E = tenantId("Expired Co"), N = tenantId("Not Yet Co");
  await status(E, "suspended"); await status(N, "suspended");
  rw((d) => {
    d.prepare("UPDATE tenants SET suspended_at = datetime('now', '-31 days') WHERE id = ?").run(E);
    d.prepare("UPDATE tenants SET suspended_at = datetime('now', '-29 days') WHERE id = ?").run(N);
  });
  let gone = false;
  for (let i = 0; i < 30 && !gone; i++) { await new Promise((res) => setTimeout(res, 1000)); gone = !tenant(E); }
  t.check(A, "a company suspended longer than its period is deleted automatically", gone && q(dbPath, "SELECT 1 FROM users WHERE email = 'admin@expired.demo'").length === 0);
  t.check(A, "a company still inside its period is kept", !!tenant(N));
  const auto = q(dbPath, "SELECT actor_email, details FROM audit_log WHERE action = 'tenant.purge.retention'")[0];
  t.check(A, "the automatic deletion is in the Platform Audit Log with where the backup is", !!auto && /Expired Co/.test(auto.details) && /archives/.test(auto.details), auto);

  // delete now: needs the exact name, backs up first, removes everything of that company only
  const del = (id, name, who = sa) => who.action("deleteTenantNowAction", [id, null, fd({ confirm_name: name })], { page: `/platform/tenants/${id}` });
  const D = R;
  const admin = q(dbPath, "SELECT id FROM users WHERE tenant_id = ?", D)[0].id;
  rw((d) => d.prepare("INSERT INTO accounts (tenant_id, name) VALUES (?, 'Retain Account 1')").run(D));
  const avatars = path.join(dataDir, "uploads", "avatars");
  fs.mkdirSync(avatars, { recursive: true });
  const mine = path.join(avatars, `u${admin}-aaaaaaaaaaaaaaaa.png`), other = path.join(avatars, `u${S.victim.users.admin}-bbbbbbbbbbbbbbbb.png`);
  fs.writeFileSync(mine, "x"); fs.writeFileSync(other, "x");
  const before = { v: fingerprint(dbPath, S.victim.tenantId).hash, a: fingerprint(dbPath, S.attacker.tenantId).hash };

  r = await del(D, "retain co");
  t.check(A, "delete now refuses a name that does not match exactly", /Type the company name/.test(r.result?.error ?? "") && !!tenant(D), r.result);
  const victimAdmin = await Client.login(base, S.victim.emails.admin);
  await del(D, "Retain Co", victimAdmin);
  t.check(A, "a Company Admin cannot delete a company", !!tenant(D));

  // a failed backup means nothing is deleted
  fs.rmSync(archives, { recursive: true, force: true }); fs.writeFileSync(archives, "blocks the archive folder");
  r = await del(D, "Retain Co");
  t.check(A, "if the backup fails, nothing is deleted", /backup before deletion failed/.test(r.result?.error ?? "") && !!tenant(D), r.result);
  fs.rmSync(archives, { force: true });

  r = await del(D, "Retain Co");
  t.check(A, "delete now removes the company, its users and accounts", !tenant(D) && q(dbPath, "SELECT 1 FROM users WHERE tenant_id = ? UNION ALL SELECT 1 FROM accounts WHERE tenant_id = ?", D, D).length === 0, r.redirect ?? r.result);
  const folder = fs.existsSync(archives) ? fs.readdirSync(archives).find((n) => n.startsWith("retain-co-")) : null;
  const listFile = folder ? path.join(archives, folder, "deleted-data.json") : null;
  const list = listFile && fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile, "utf8")) : null;
  t.check(A, "the archive lists what was deleted (users, accounts, row counts)",
    !!list && list.users.some((u) => u.email === "admin@retain.demo") && list.accounts.includes("Retain Account 1") && list.rows_deleted.accounts === 1, list?.rows_deleted);
  const bdir = list ? path.join(archives, folder, list.backup, "retentia.db") : null;
  let restorable = false;
  if (bdir && fs.existsSync(bdir)) { const b = new Database(bdir, { readonly: true }); restorable = !!b.prepare("SELECT 1 FROM tenants WHERE id = ?").get(D); b.close(); }
  t.check(A, "the backup taken before deletion still holds the company (restorable)", restorable);
  t.check(A, "the deleted users' photos are removed, other users' photos stay", !fs.existsSync(mine) && fs.existsSync(other));
  t.check(A, "other companies are untouched", fingerprint(dbPath, S.victim.tenantId).hash === before.v && fingerprint(dbPath, S.attacker.tenantId).hash === before.a);
  t.check(A, "the manual deletion is in the Platform Audit Log and survives the company",
    q(dbPath, "SELECT 1 FROM audit_log WHERE action = 'tenant.purge.manual' AND tenant_id IS NULL AND details LIKE '%Retain Co%'").length === 1);
  fs.rmSync(other, { force: true });
}

// ---------------------------------------------------------------- OBS-0007: plan tiers set the seat range; downgrades allowed
async function obs0007PlanTiers(t, base, dbPath, page) {
  const A = "OBS-0007 plan tiers";
  const sa = await Client.login(base, SA_EMAIL);
  let n = 0;
  const create = (plan, seats) => sa.action("createTenantAction", [null, fd({ name: `Tier Co ${plan} ${seats}`, plan_tier: plan, seat_limit: String(seats), admin_name: "T", admin_email: `tier${++n}@tier.demo` })], { page: "/platform" });
  const cases = [["Starter", 1, true], ["Starter", 9, true], ["Starter", 10, false], ["Growth", 9, false], ["Growth", 10, true], ["Growth", 99, true], ["Growth", 100, false], ["Enterprise", 99, false], ["Enterprise", 100, true]];
  const got = [];
  for (const [plan, seats, ok] of cases) { const r = await create(plan, seats); got.push(`${plan} ${seats}: ${r.result?.ok ? "ok" : r.result?.error}`); if (!!r.result?.ok !== ok) got.push("  ^ WRONG"); }
  t.check(A, "Starter takes 1-9 seats, Growth 10-99, Enterprise 100 or more", !got.some((x) => x.includes("WRONG")), got.join(" | "));

  // the form moves the seat limit to the tier's minimum
  const p = await page(SA_EMAIL);
  await p.goto(base + "/platform");
  const seen = {};
  for (const tier of ["Growth", "Enterprise", "Starter"]) {
    await p.selectOption("#new-tier", tier);
    seen[tier] = [await p.inputValue("#new-seats"), await p.getAttribute("#new-seats", "min"), await p.getAttribute("#new-seats", "max")];
  }
  t.check(A, "picking a tier sets the seat limit to that tier's minimum (and its allowed range)",
    JSON.stringify(seen) === JSON.stringify({ Growth: ["10", "10", "99"], Enterprise: ["100", "100", "100000"], Starter: ["1", "1", "9"] }), seen);

  // downgrade below the seats in use is allowed, with a clear message; new users are then blocked
  const G = q(dbPath, "SELECT id FROM tenants WHERE name = 'Tier Co Growth 10'")[0].id;
  for (const e of ["two@tier.demo", "three@tier.demo"]) await sa.action("createCompanyAdminAction", [G, null, fd({ name: e, email: e })], { page: `/platform/tenants/${G}` });
  const upd = (plan, seats, name = "Tier Co Growth 10") => sa.action("updateTenantAction", [G, null, fd({ name, plan_tier: plan, seat_limit: String(seats) })], { page: `/platform/tenants/${G}` });
  let r = await upd("Starter", 2);
  const row = q(dbPath, "SELECT plan_tier, seat_limit FROM tenants WHERE id = ?", G)[0];
  t.check(A, "downgrading below the seats in use is allowed and says what it means", row.plan_tier === "Starter" && row.seat_limit === 2 && /3 users are active/.test(r.result?.ok ?? ""), r.result);
  r = await sa.action("createCompanyAdminAction", [G, null, fd({ name: "four", email: "four@tier.demo" })], { page: `/platform/tenants/${G}` });
  t.check(A, "after the downgrade no one new can be added until seats drop", /Seat limit reached/.test(r.result?.error ?? ""), r.result);
  r = await upd("Growth", 5);
  t.check(A, "a seat limit outside the tier is refused on the company page too", /Seat limit for Growth must be 10/.test(r.result?.error ?? ""), r.result);
  // an older company whose seats don't fit its tier can still be renamed without touching seats
  const rw = new Database(dbPath); rw.prepare("UPDATE tenants SET plan_tier = 'Starter', seat_limit = 10 WHERE id = ?").run(G); rw.close();
  r = await upd("Starter", 10, "Tier Co Renamed");
  t.check(A, "an older company outside its tier range can still be renamed", !!r.result?.ok && q(dbPath, "SELECT name FROM tenants WHERE id = ?", G)[0].name === "Tier Co Renamed", r.result);
}

// ---------------------------------------------------------------- OBS-0008: transfer never deletes; delete only after transfer, with a reason
async function obs0008DeleteUser(t, base, dbPath, S, page) {
  const A = "OBS-0008 delete user";
  const T = S.victim.tenantId;
  const admin = await Client.login(base, S.victim.emails.admin);
  const mk = async (name, email, reportsTo) => {
    await admin.action("createUserAction", [null, fd({ name, email, password: PW, ...(reportsTo ? { reports_to: String(reportsTo) } : {}) })], { page: "/w/admin/users" });
    return q(dbPath, "SELECT id FROM users WHERE email = ?", email)[0]?.id;
  };
  const M = await mk("Del Manager", "del.manager@brightwave.demo");
  const X = await mk("Mario Del", "mario.del@brightwave.demo", M);
  const Y = await mk("Del Report", "del.report@brightwave.demo", X);
  const rw = new Database(dbPath); const acc = Number(rw.prepare("INSERT INTO accounts (tenant_id, name, owner_id) VALUES (?, 'Del Account', ?)").run(T, X).lastInsertRowid); rw.close();
  if (!M || !X || !Y) return t.check(A, "setup: three users", false, { M, X, Y });
  const marioSession = await Client.login(base, "mario.del@brightwave.demo");
  const del = (args, who = admin, id = X) => who.action("deleteUserAction", [id, null, fd(args)], { page: `/w/admin/users/${id}` });
  const good = { reason: "Other", reason_other: "Left for a partner company", confirm: "mario.del@brightwave.demo" };

  // page: transfer first; the reporting manager is offered but not pre-selected; Disable is off
  const p = await page(S.victim.emails.admin);
  await p.goto(`${base}/w/admin/users/${X}`);
  const sel = await p.$$eval("#successor option", (os) => os.map((o) => ({ v: o.value, t: o.textContent, s: o.selected })));
  t.check(A, "the reporting manager is offered as a fallback, not chosen by default",
    sel[0].v === "" && sel[0].s && sel[1]?.t.includes("Del Manager (reporting manager)") && sel.length > 3, sel.slice(0, 3));
  t.check(A, "transfer does not disable the person by default", (await p.isChecked('input[name="disable"]')) === false);
  t.check(A, "the Delete section asks to transfer first while they still have accounts or reports",
    (await p.locator("#del-reason").count()) === 0 && /Transfer them above first/.test(await p.textContent("body")));

  let r = await del(good);
  t.check(A, "delete is refused until accounts and direct reports are transferred", /Transfer .* first/.test(r.result?.error ?? "") && q(dbPath, "SELECT 1 FROM users WHERE id = ?", X).length === 1, r.result);

  // transfer to someone who is NOT in their reporting line: allowed, and the person stays active
  r = await admin.action("offboardUserAction", [X, null, fd({ to_user_id: String(S.victim.users.csm1), move_grants: "on" })], { page: `/w/admin/users/${X}` });
  const after = q(dbPath, "SELECT (SELECT owner_id FROM accounts WHERE id = ?) owner, (SELECT reports_to FROM users WHERE id = ?) yto, (SELECT status FROM users WHERE id = ?) xs", acc, Y, X)[0];
  t.check(A, "accounts and reports can go to anyone, not only the manager; the person stays active",
    after.owner === S.victim.users.csm1 && after.yto === S.victim.users.csm1 && after.xs === "active", { r: r.result, after });

  r = await del({ ...good, reason: "" });
  t.check(A, "a reason is required", /reason/.test(r.result?.error ?? ""), r.result);
  r = await del({ ...good, reason_other: "" });
  t.check(A, "Other needs a written reason", /Other/.test(r.result?.error ?? ""), r.result);
  r = await del({ ...good, confirm: "someone@else.demo" });
  t.check(A, "the email must be typed to confirm", /to confirm/.test(r.result?.error ?? ""), r.result);
  r = await del(good, admin, S.victim.users.admin);
  t.check(A, "you cannot delete yourself", /yourself/.test(r.result?.error ?? ""), r.result);
  const attacker = await Client.login(base, S.attacker.emails.admin);
  r = await del(good, attacker);
  t.check(A, "another company's admin cannot delete this user", q(dbPath, "SELECT 1 FROM users WHERE id = ?", X).length === 1, r.result ?? r.status);
  const csm = await Client.login(base, S.victim.emails.csm1);
  await del(good, csm);
  t.check(A, "a non-admin cannot delete users", q(dbPath, "SELECT 1 FROM users WHERE id = ?", X).length === 1);

  const archives = path.join(path.dirname(dbPath), "archives");
  r = await del(good);
  const email = "mario.del@brightwave.demo";
  const leftovers = q(dbPath, "SELECT 'users' t FROM users WHERE email = ? UNION ALL SELECT 'audit' FROM audit_log WHERE lower(actor_email) = ? OR instr(lower(details), ?) > 0", email, email, email);
  t.check(A, "delete removes the user and their email from the whole database (audit keeps the name)",
    q(dbPath, "SELECT 1 FROM users WHERE id = ?", X).length === 0 && leftovers.length === 0 && q(dbPath, "SELECT 1 FROM audit_log WHERE actor_email = 'deleted user (Mario Del)'").length > 0, { redirect: r.redirect, leftovers });
  const log = q(dbPath, "SELECT details FROM audit_log WHERE action = 'user.delete' ORDER BY id DESC LIMIT 1")[0]?.details ?? "";
  t.check(A, "the reason is recorded in the Company Audit Log", /"reason":"Other"/.test(log) && /partner company/.test(log), log);
  const folder = fs.existsSync(archives) ? fs.readdirSync(archives).find((n) => n.startsWith(`user-${X}-`)) : null;
  let inBackup = false;
  if (folder) { const b = fs.readdirSync(path.join(archives, folder)).find((n) => n.startsWith("backup-")); const d = new Database(path.join(archives, folder, b, "retentia.db"), { readonly: true }); inBackup = !!d.prepare("SELECT 1 FROM users WHERE email = ?").get(email); d.close(); }
  t.check(A, "a backup holding the user was taken before the deletion", inBackup, folder);
  t.check(A, "their sessions end", (await marioSession.get("/w")).status !== 200);
  t.check(A, "the people and accounts they handed over are untouched",
    q(dbPath, "SELECT owner_id FROM accounts WHERE id = ?", acc)[0]?.owner_id === S.victim.users.csm1 && q(dbPath, "SELECT 1 FROM users WHERE id = ?", Y).length === 1);
}

// ---------------------------------------------------------------- OBS-0007 (downsizing): select accounts and reassign them together
async function obs0007BulkReassign(t, base, dbPath, S, page) {
  const A = "OBS-0007 bulk reassign";
  const T = S.victim.tenantId, U = S.victim.users;
  const owned = (uid) => q(dbPath, "SELECT id, name FROM accounts WHERE tenant_id = ? AND owner_id = ? ORDER BY id", T, uid);
  const two = owned(U.csm2).slice(0, 2);
  if (two.length < 2) return t.check(A, "setup: csm2 owns two accounts", false);

  const p = await page(S.victim.emails.admin);
  await p.goto(base + "/w/accounts");
  for (const a of two) await p.check(`input[name="ids"][value="${a.id}"]`);
  const label = await p.textContent('#bulk-reassign span[aria-live]');
  await p.selectOption("#bulk-owner", String(U.csm1));
  await p.click('#bulk-reassign button[type="submit"]');
  await p.waitForSelector("#bulk-reassign p.text-emerald-700", { timeout: 10000 }).catch(() => null);
  const msg = await p.textContent("#bulk-reassign").catch(() => "");
  const nowOwners = q(dbPath, `SELECT owner_id FROM accounts WHERE id IN (${two.map((a) => a.id).join(",")})`).map((x) => x.owner_id);
  t.check(A, "an admin ticks accounts, picks a new owner and reassigns them in one go",
    label.includes("2 selected") && nowOwners.every((o) => o === U.csm1) && /Reassigned 2 account/.test(msg), { label, msg, nowOwners });
  t.check(A, "each moved account gets an audit entry",
    q(dbPath, `SELECT COUNT(*) n FROM audit_log WHERE action = 'account.update' AND details LIKE '%bulk reassignment%' AND account_id IN (${two.map((a) => a.id).join(",")})`)[0].n === 2);

  // CSMs (no team) don't get it; outsiders and other companies are refused
  // (csm1 has a direct report after the OBS-0008 test, so csm2 is the plain CSM here)
  const csmPage = await page(S.victim.emails.csm2);
  await csmPage.goto(base + "/w/accounts");
  t.check(A, "a CSM without a team sees no reassign tick boxes", (await csmPage.locator('input[name="ids"]').count()) === 0);
  const ids = two.map((a) => String(a.id));
  const act = (who, owner) => who.action("bulkReassignAccountsAction", [null, fd({ ids, owner_id: String(owner) })], { page: "/w/accounts" });
  let r = await act(await Client.login(base, S.victim.emails.csm2), U.csm2);
  t.check(A, "a CSM cannot call it directly", /permission/.test(r.result?.error ?? "") && q(dbPath, `SELECT owner_id FROM accounts WHERE id = ?`, two[0].id)[0].owner_id === U.csm1, r.result);
  r = await act(await Client.login(base, S.attacker.emails.admin), S.attacker.users.admin);
  t.check(A, "another company's admin cannot reassign these accounts", !!r.result?.error && q(dbPath, `SELECT owner_id FROM accounts WHERE id = ?`, two[0].id)[0].owner_id === U.csm1, r.result);
  r = await act(await Client.login(base, S.victim.emails.director), U.admin);
  t.check(A, "a manager can only hand accounts to people in their own team", /your team/.test(r.result?.error ?? ""), r.result);
  r = await act(await Client.login(base, S.victim.emails.director), U.csm2);
  t.check(A, "a manager can reassign within their team", !!r.result?.ok && q(dbPath, `SELECT owner_id FROM accounts WHERE id = ?`, two[0].id)[0].owner_id === U.csm2, r.result);
}

// ---------------------------------------------------------------- OBS-0413: an admin password reset stops the lock-out clock
async function obs0413ResetLiftsLock(t, base, dbPath, S) {
  const A = "OBS-0413 reset lifts lock";
  const wrong = (email) => new Client(base).action("loginAction", [null, fd({ email, password: "Wrong-password-1!" })], { page: "/login" });
  const locked = (email) => q(dbPath, "SELECT 1 FROM login_attempts WHERE key = ? AND locked_until > strftime('%Y-%m-%dT%H:%M:%fZ','now')", `email:${email}`).length > 0;
  const signIn = async (email, pw) => { try { await Client.login(base, email, pw); return true; } catch (e) { return String(e); } };

  // Super Admin resets a locked Company Admin
  const cadmin = S.attacker.emails.admin;
  for (let i = 0; i < 5; i++) await wrong(cadmin);
  const wasLocked = locked(cadmin);
  { const d = new Database(dbPath); d.prepare("DELETE FROM login_attempts WHERE key LIKE 'ip:%'").run(); d.close(); } // one test machine = one address
  const sa = await Client.login(base, SA_EMAIL);
  let r = await sa.action("platformResetPasswordAction", [S.attacker.tenantId, S.attacker.users.admin, null], { page: `/platform/tenants/${S.attacker.tenantId}` });
  const temp = /: (\S+?)(?: \(|$)/.exec(r.result?.ok ?? "")?.[1];
  t.check(A, "Super Admin reset of a locked Company Admin lifts the lock and says so", wasLocked && !locked(cadmin) && /lock is lifted/.test(r.result?.ok ?? ""), r.result);
  t.check(A, "the Company Admin can sign in straight away with the temporary password", (await signIn(cadmin, temp)) === true);

  // Company Admin resets a locked user
  const user = S.victim.emails.csm2;
  for (let i = 0; i < 5; i++) await wrong(user);
  const userLocked = locked(user);
  { const d = new Database(dbPath); d.prepare("DELETE FROM login_attempts WHERE key LIKE 'ip:%'").run(); d.close(); }
  const admin = await Client.login(base, S.victim.emails.admin);
  r = await admin.action("resetUserPasswordAction", [S.victim.users.csm2, null], { page: `/w/admin/users/${S.victim.users.csm2}` });
  const temp2 = /: (\S+?)(?:\. Their|$)/.exec(r.result?.ok ?? "")?.[1];
  t.check(A, "Company Admin reset of a locked user lifts the lock", userLocked && !locked(user) && /lock is lifted/.test(r.result?.ok ?? ""), r.result);
  t.check(A, "the user can sign in straight away with the temporary password", (await signIn(user, temp2)) === true);
  const log = q(dbPath, "SELECT details FROM audit_log WHERE action IN ('company_admin.reset_password','user.reset_password') ORDER BY id DESC LIMIT 2").map((x) => x.details).join(" ");
  t.check(A, "the audit log records that the lock was lifted", (log.match(/"sign_in_lock_lifted":true/g) ?? []).length === 2, log);
}

// ---------------------------------------------------------------- OBS-0413: clear lock message + Unlock buttons
async function obs0413Unlock(t, base, dbPath, S, page) {
  const A = "OBS-0413 unlock";
  const wrong = (email) => new Client(base).action("loginAction", [null, fd({ email, password: "Wrong-password-1!" })], { page: "/login" });
  const locked = (email) => q(dbPath, "SELECT 1 FROM login_attempts WHERE key = ? AND locked_until > strftime('%Y-%m-%dT%H:%M:%fZ','now')", `email:${email}`).length > 0;
  // the tests send every wrong password from one address; drop that per-address counter so only the per-email lock is tested
  const clearIpLocks = () => { const d = new Database(dbPath); d.prepare("DELETE FROM login_attempts WHERE key LIKE 'ip:%'").run(); d.close(); };
  const lockUp = async (email) => { let r; for (let i = 0; i < 6; i++) r = await wrong(email); clearIpLocks(); return r.result?.error ?? ""; };
  clearIpLocks();

  const user = S.victim.emails.director, uid = S.victim.users.director;
  const msg = await lockUp(user);
  const ghost = await lockUp("nobody.here@brightwave.demo");
  t.check(A, "the lock message no longer says 'ask your company admin' and names who can unlock",
    !/ask your company admin/i.test(msg) && /Company Admin or the platform Super Admin/.test(msg), msg);
  t.check(A, "the message is the same for an email that does not exist (reveals nothing)", msg === ghost, ghost);

  const p = await page(S.victim.emails.admin);
  await p.goto(base + "/w/admin/users");
  t.check(A, "Users & Access shows who is locked and until when", /Locked until \d{1,2}:\d{2} (AM|PM)/.test(await p.textContent("body")));
  await p.goto(`${base}/w/admin/users/${uid}`);
  const hasButton = (await p.getByRole("button", { name: "Unlock sign-in" }).count()) === 1;
  const csm = await Client.login(base, S.victim.emails.csm1);
  await csm.action("unlockUserAction", [uid, null], { page: `/w/admin/users/${uid}` });
  const other = await Client.login(base, S.attacker.emails.admin);
  await other.action("unlockUserAction", [uid, null], { page: `/w/admin/users/${uid}` });
  t.check(A, "a non-admin and another company's admin cannot unlock", locked(user));
  await p.getByRole("button", { name: "Unlock sign-in" }).click();
  await p.waitForSelector("text=can sign in again", { timeout: 10000 }).catch(() => null);
  t.check(A, "a Company Admin unlocks a user from their page", hasButton && !locked(user));
  t.check(A, "the user signs in straight away with their own password", await Client.login(base, user).then(() => true, (e) => String(e)) === true);

  const cadmin = S.victim.emails.admin, cid = S.victim.users.admin;
  await lockUp(cadmin);
  const sp = await page(SA_EMAIL);
  await sp.goto(`${base}/platform/tenants/${S.victim.tenantId}`);
  const shown = /Locked until/.test(await sp.textContent("body"));
  await sp.getByRole("button", { name: "Unlock", exact: true }).click();
  await sp.waitForSelector("text=can sign in again", { timeout: 10000 }).catch(() => null);
  t.check(A, "the Super Admin sees a locked Company Admin and unlocks them from the company page", shown && !locked(cadmin));
  t.check(A, "unlocks are in the audit logs",
    q(dbPath, "SELECT scope FROM audit_log WHERE action = 'user.unlock' ORDER BY id").map((x) => x.scope).join() === "company,platform");
}
