// PHASE 7: proof for each fix made from Nick's hands-on observation tracker (docs/observations).
// One section per observation ID. Runs on the same scratch database and server as phases 1-4 and 6.
import { createRequire } from "node:module";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { APP, Client, fd, MFA_SECRETS, MFA_USED, PASSWORDS, q, SA_EMAIL, Suite } from "./lib.mjs";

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
