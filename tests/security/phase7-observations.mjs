// PHASE 7: proof for each fix made from Nick's hands-on observation tracker (docs/observations).
// One section per observation ID. Runs on the same scratch database and server as phases 1-4 and 6.
import { createRequire } from "node:module";
import { Client, SA_EMAIL, Suite } from "./lib.mjs";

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
