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
