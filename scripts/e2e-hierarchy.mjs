// End-to-end check of the customer Parent / Child account hierarchy, run against a SCRATCH COPY of
// data/retentia.db (the live database is only read, via SQLite's online backup API).
//
//   node node_modules/next/dist/bin/next build       (once, so .next is current)
//   node scripts/e2e-hierarchy.mjs                   (SHOTS=0 to skip the documentation screenshots)
//
// Uses the Northstar Cloud demo tenant: Alex Rivera (Company Admin), Jordan Lee (CSM, Parent owner),
// Priya Nair (Jordan's manager), Sofia Martinez (exception CSM outside Jordan's tree).
// Test-only passwords are written to the scratch copy only.
import { chromium } from "playwright";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = process.cwd();
const LIVE = path.join(ROOT, "data", "retentia.db");
const PORT = Number(process.env.E2E_PORT || 3210);
const BASE = `http://localhost:${PORT}`;
const PW = "E2e-Hierarchy@2026"; // scratch-only test password
const SHOTS = process.env.SHOTS !== "0";
const OUT = path.join(ROOT, "docs", "screenshots", "workspace");
const TENANT = 8; // Northstar Cloud
const U = { admin: "alex.rivera@northstar.demo", owner: "jordan.lee@northstar.demo", manager: "priya.nair@northstar.demo", exception: "sofia.martinez@northstar.demo" };
const PARENT = "Bluefin Logistics - HQ";
const KIDS = [
  { name: "Bluefin Logistics - Germany", seg: "Germany", arr: 250000, days: 45, score: 55, status: "yellow" },
  { name: "Bluefin Logistics - India", seg: "India", arr: 150000, days: 120, score: 90, status: "green" },
  { name: "Bluefin Logistics - China", seg: "China", arr: 100000, days: 20, score: 25, status: "red", exception: true },
];
const P = { arr: 500000, days: 200, score: 82, status: "green" };

// ---------- scratch database ----------
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "retentia-e2e-"));
const DBP = path.join(dir, "retentia.db");
if (path.resolve(DBP) === path.resolve(LIVE)) throw new Error("refusing to touch the live database");
{
  const live = new Database(LIVE, { readonly: true, fileMustExist: true });
  await live.backup(DBP);
  live.close();
}
const db = new Database(DBP);
const hash = bcrypt.hashSync(PW, 10);
for (const e of Object.values(U)) db.prepare("UPDATE users SET password_hash = ?, status = 'active' WHERE email = ?").run(hash, e);
const uid = (e) => db.prepare("SELECT id FROM users WHERE email = ?").get(e).id;
const ID = Object.fromEntries(Object.entries(U).map(([k, e]) => [k, uid(e)]));
// drop any leftovers of an earlier run in the copy
db.prepare("DELETE FROM accounts WHERE tenant_id = ? AND name LIKE 'Bluefin Logistics - %'").run(TENANT);
console.log("scratch db:", DBP);

// ---------- server on the scratch copy ----------
const srv = spawn(process.execPath, [path.join(ROOT, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(PORT)], {
  cwd: ROOT, env: { ...process.env, RETENTIA_DB_PATH: DBP, NODE_ENV: "production" }, stdio: ["ignore", "pipe", "pipe"],
});
let srvLog = "";
srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
for (let i = 0; ; i++) {
  try { const r = await fetch(`${BASE}/login`); if (r.ok) break; } catch {}
  if (i > 120) { console.log(srvLog); throw new Error("server did not start"); }
  await new Promise((r) => setTimeout(r, 500));
}

// ---------- helpers ----------
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const acc = (name) => db.prepare("SELECT * FROM accounts WHERE tenant_id = ? AND name = ?").get(TENANT, name);

const browser = await chromium.launch();
let context, page;
async function login(email) {
  if (context) await context.close();
  context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(`${BASE}/login`);
  await page.fill("#email", email);
  await page.fill("#password", PW);
  await page.click("button[type=submit]");
  await page.waitForURL("**/w");
}
const go = (p) => page.goto(BASE + p, { waitUntil: "networkidle" });
const shot = async (name, opts = {}) => {
  if (!SHOTS) return;
  fs.mkdirSync(OUT, { recursive: true });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, name), ...opts });
  console.log("      captured", name);
};
const visibleNames = async () => (await page.locator("tbody tr td:first-child a").allInnerTexts()).map((s) => s.trim());
const modal = () => page.locator("div.fixed.inset-0");
async function saveModal() {
  await modal().getByRole("button", { name: "Save", exact: true }).click();
}

try {
  // ======================= 1 · create Parent + Children as the Company Admin =======================
  await login(U.admin);
  await go("/w/accounts");
  await page.getByRole("button", { name: "+ New account" }).click();
  await page.fill("#acc-name", PARENT);
  await page.fill("#acc-dim", "Geography");
  await page.selectOption("#acc-owner", String(ID.owner));
  await page.fill("#renewal_date", iso(P.days));
  await page.fill("input[name=metric_28]", String(P.arr));
  await shot("40-new-parent-account.png");
  await saveModal();
  await page.waitForURL(/\/w\/accounts\/\d+/);
  const parent = acc(PARENT);
  check("Parent account created top-level with dimension", parent && parent.parent_account_id === null && parent.child_dimension_type === "Geography" && parent.owner_id === ID.owner);

  for (const k of KIDS) {
    await go("/w/accounts");
    await page.getByRole("button", { name: "+ New account" }).click();
    await page.fill("#acc-name", k.name);
    await page.getByRole("radio", { name: "Child account" }).check();
    await page.selectOption("#acc-parent", { label: PARENT });
    const inheritedOwner = await page.inputValue("#acc-owner");
    const note = await page.getByText("Defaulted to Parent Account CSM — you can override below as an exception.").isVisible();
    check(`${k.seg}: CSM defaults to Parent CSM with helper note`, inheritedOwner === String(ID.owner) && note, `owner=${inheritedOwner}`);
    await page.fill("#acc-seg", k.seg);
    if (k.exception) {
      await page.selectOption("#acc-owner", String(ID.exception));
      const warn = await page.getByText(/Exception CSM: differs from the Parent/).isVisible();
      check(`${k.seg}: admin override shows exception note`, warn);
    }
    await page.fill("#renewal_date", iso(k.days));
    await page.fill("input[name=metric_28]", String(k.arr));
    if (k.seg === "Germany") await shot("41-new-child-inherited-csm.png");
    if (k.exception) await shot("42-new-child-exception-csm.png");
    await saveModal();
    await page.waitForURL(/\/w\/accounts\/\d+/);
    const row = acc(k.name);
    check(`${k.seg}: saved as Child of Parent, segment + owner correct`,
      row && row.parent_account_id === parent.id && row.child_segment_label === k.seg && row.owner_id === (k.exception ? ID.exception : ID.owner),
      `owner_id=${row?.owner_id}`);
  }
  const audits = db.prepare("SELECT details FROM audit_log WHERE account_id = ? ORDER BY id DESC LIMIT 1").get(acc(KIDS[2].name).id);
  check("Audit log records exception CSM on create", /exception to Parent CSM/.test(audits?.details ?? ""), audits?.details);

  // deterministic health for the roll-up maths (scores otherwise depend on the tenant's rules)
  const setH = db.prepare("UPDATE accounts SET score = ?, status = ? WHERE id = ?");
  setH.run(P.score, P.status, parent.id);
  for (const k of KIDS) setH.run(k.score, k.status, acc(k.name).id);

  // ======================= 2 · server-side guards (tampered form posts) =======================
  const tamper = async (targetName, parentId, expect, label) => {
    await go(`/w/accounts/${acc(targetName).id}`);
    await page.getByRole("button", { name: "Edit account" }).click();
    await page.evaluate((pid) => {
      const f = document.querySelector("div.fixed form");
      f.querySelector("input[name=hierarchy_role]").value = "child";
      f.querySelector("select[name=parent_account_id]")?.remove();
      const i = document.createElement("input"); i.type = "hidden"; i.name = "parent_account_id"; i.value = String(pid); f.appendChild(i);
    }, parentId);
    await saveModal();
    const ok = await page.getByText(expect).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
    check(label, ok && acc(targetName).parent_account_id === null);
  };
  await tamper(PARENT, acc(KIDS[0].name).id, /circular hierarchy/, "Cycle prevented: Parent cannot become a child of its own Child");
  await tamper(PARENT, parent.id, /cannot be its own parent/, "Self-parent prevented");
  const foreign = db.prepare("SELECT id FROM accounts WHERE tenant_id != ? LIMIT 1").get(TENANT);
  await tamper(PARENT, foreign.id, /Parent account not found in this company/, "Cross-tenant parent rejected");

  // ======================= 3 · roll-up maths on the Parent detail page =======================
  await go(`/w/accounts/${parent.id}`);
  const fam = page.locator("#family");
  const famText = await fam.innerText();
  const total = P.arr + KIDS.reduce((s, k) => s + k.arr, 0);
  const wavg = Math.round((P.score * P.arr + KIDS.reduce((s, k) => s + k.score * k.arr, 0)) / total);
  check("Combined family ARR = $1.0M (parent $500K + children $500K)", famText.includes("$1.0M") && famText.includes("Parent standalone $500K") && famText.includes("children $500K"));
  check("Family health counts 2 Green · 1 Amber · 1 Red", /2 Green/.test(famText) && /1 Amber/.test(famText) && /1 Red/.test(famText));
  check(`Family health indicator = Green · ${wavg} (ARR-weighted)`, famText.includes(`Green· ${wavg}`) || famText.includes(`Green · ${wavg}`) || famText.includes(`Green\n· ${wavg}`), famText.split("\n").slice(0, 12).join(" | "));
  check("Earliest family renewal = China, 20 days", /20 days/.test(famText) && famText.includes("Bluefin Logistics - China"));
  check("Child count 3 and CSMs listed", /Child accounts\s*3/i.test(famText) && famText.includes("Jordan Lee") && famText.includes("Sofia Martinez"));
  check("Exception CSM highlighted in child table", (await fam.locator("tr", { hasText: "China" }).getByText("Exception CSM").count()) === 1);
  await page.locator("#family").scrollIntoViewIfNeeded();
  await shot("43-parent-family-rollup.png", { clip: { x: 240, y: 80, width: 1200, height: 510 } });
  // slicing
  await fam.getByRole("link", { name: "Germany", exact: true }).click();
  await page.waitForURL(/seg=Germany/);
  const sliced = await page.locator("#family tbody tr").allInnerTexts();
  check("Slice by segment = Germany shows only Germany", sliced.length === 1 && sliced[0].includes("Germany"));
  await go(`/w/accounts/${parent.id}?hs=red#family`);
  const red = await page.locator("#family tbody tr").allInnerTexts();
  check("Slice by health = Red shows only China", red.length === 1 && red[0].includes("China"));
  await page.locator("#family").scrollIntoViewIfNeeded();
  await shot("44-parent-family-slice-red.png");

  // child banner
  await go(`/w/accounts/${acc(KIDS[0].name).id}`);
  check("Child page banner links back to Parent with segment", (await page.getByText(/Part of/).innerText()).includes(`${PARENT}`) && (await page.getByRole("link", { name: PARENT }).count()) === 1 && (await page.getByText("Germany", { exact: true }).count()) >= 1);
  await shot("45-child-account-banner.png", { clip: { x: 0, y: 0, width: 1440, height: 330 } });

  // ======================= 4 · Accounts list: badges, filters, roll-up toggle =======================
  await go("/w/accounts");
  const parentRow = page.locator("tbody tr", { has: page.getByRole("link", { name: PARENT, exact: true }) });
  check("Parent row shows 'Parent · 3 children' badge", (await parentRow.getByText("Parent · 3 children").count()) === 1);
  const rowsTxt = await page.locator("tbody tr").allInnerTexts();
  const pi = rowsTxt.findIndex((t) => t.startsWith(PARENT));
  check("Children listed directly under their Parent (tree view)", KIDS.every((k) => { const i = rowsTxt.findIndex((t) => t.includes(k.name)); return i > pi && i <= pi + 3; }));
  check("Child rows show '↳ Child of' badge + segment", rowsTxt.filter((t) => t.includes(`↳ Child of ${PARENT}`)).length === 3);
  const before = (await page.locator("p.muted").first().innerText()).match(/(\d+) account/)?.[1];
  check("Portfolio count counts each account once (12 + 4 = 16)", before === "16", `subtitle count ${before}`);
  await go("/w/accounts?hier=child");
  check("Filter: Child accounts = 3", (await visibleNames()).length === 3);
  await go("/w/accounts?hier=parent");
  check("Filter: Parent accounts = 1", (await visibleNames()).join() === PARENT);
  await go("/w/accounts?hier=standalone");
  check("Filter: Standalone = 12 original accounts", (await visibleNames()).length === 12);
  await go(`/w/accounts?family=${parent.id}&rollup=1`);
  const rollTxt = await page.locator("tbody tr").first().innerText();
  check("Parent family filter + Family Roll-Up column", (await visibleNames()).length === 4 && rollTxt.includes("$1.0M") && /2 G/.test(rollTxt));
  await shot("46-accounts-family-rollup.png");

  // dashboard widget
  await go("/w/dashboard");
  const widget = page.locator("section", { has: page.getByRole("heading", { name: "Top parent account families" }) });
  check("Dashboard shows Top parent account families", (await widget.count()) === 1 && (await widget.innerText()).includes(PARENT) && (await widget.innerText()).includes("$1.0M"));
  check("Dashboard Accounts KPI counts 16 (no double counting)", (await page.locator(".card", { hasText: "Accounts" }).first().innerText()).includes("16"));
  await widget.scrollIntoViewIfNeeded();
  await shot("47-dashboard-parent-families.png");

  // ======================= 5 · visibility scoping =======================
  const famNames = [PARENT, ...KIDS.map((k) => k.name)];
  await login(U.owner);
  await go("/w/accounts");
  let seen = await visibleNames();
  check("Parent owner (Jordan) sees Parent + all 3 Children incl. exception CSM's China", famNames.every((n) => seen.includes(n)));
  await login(U.manager);
  await go("/w/accounts");
  seen = await visibleNames();
  check("Parent owner's manager (Priya) sees the whole family", famNames.every((n) => seen.includes(n)));
  await login(U.exception);
  await go("/w/accounts");
  seen = await visibleNames();
  check("Exception CSM (Sofia) sees only her Child (China), not Parent or siblings",
    seen.includes(KIDS[2].name) && !seen.includes(PARENT) && !seen.includes(KIDS[0].name) && !seen.includes(KIDS[1].name));
  const r404 = await page.goto(`${BASE}/w/accounts/${parent.id}`);
  check("Exception CSM gets 404 on the Parent detail page", r404.status() === 404);
  await go(`/w/accounts/${acc(KIDS[2].name).id}`);
  check("Exception CSM sees read-only parent name context (no link)",
    (await page.getByText(/Part of/).innerText()).includes(PARENT) && (await page.getByRole("link", { name: PARENT }).count()) === 0);
  await shot("48-exception-csm-child-view.png", { clip: { x: 0, y: 0, width: 1440, height: 330 } });

  // ======================= 6 · Parent CSM reassignment cascade =======================
  await login(U.admin);
  await go(`/w/accounts/${parent.id}`);
  await page.getByRole("button", { name: "Edit account" }).click();
  await page.selectOption("#acc-owner", String(ID.manager));
  const cascade = page.getByLabel(/Also update child accounts that currently share this CSM/);
  check("Cascade checkbox appears (checked) when Parent CSM changes", await cascade.isChecked());
  await shot("49-parent-csm-cascade.png");
  await saveModal();
  await page.getByText(/Saved \d+ change/).waitFor();
  check("Cascade moved Germany + India to the new CSM",
    acc(KIDS[0].name).owner_id === ID.manager && acc(KIDS[1].name).owner_id === ID.manager && acc(PARENT).owner_id === ID.manager);
  check("Cascade left the exception CSM's China untouched", acc(KIDS[2].name).owner_id === ID.exception);

  // ======================= 7 · CSV import with parent_account_name / child_segment_label =======================
  const csv = path.join(dir, "bluefin-import.csv");
  fs.writeFileSync(csv, `Account Name,Parent Account Name,Child Segment Label,ARR\n"Bluefin Logistics - Brazil","${PARENT}",Brazil,80000\n"Bluefin Logistics - Japan","bluefin logistics - hq",Japan,60000\n"Bluefin Logistics - Loop","Bluefin Logistics - Germany",Loop,1\n`);
  await go("/w/admin/import");
  await page.setInputFiles("input[type=file]", csv);
  await page.getByRole("button", { name: /Import 3 row/ }).click();
  await page.getByText(/Import complete/).waitFor();
  const imp = await page.locator("div.bg-emerald-50").innerText();
  const br = acc("Bluefin Logistics - Brazil"), jp = acc("Bluefin Logistics - Japan"), lp = acc("Bluefin Logistics - Loop");
  check("Import links child by parent name + segment and inherits Parent CSM",
    br?.parent_account_id === parent.id && br?.child_segment_label === "Brazil" && br?.owner_id === ID.manager && jp?.parent_account_id === parent.id);
  check("Import refuses a child-of-a-child (two-level rule) and reports it", lp && lp.parent_account_id === null && /hierarchy not applied/.test(imp));
  await shot("50-import-parent-child.png");
} catch (e) {
  check("script error", false, e.stack);
} finally {
  await browser.close();
  srv.kill();
  db.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
fs.writeFileSync(path.join(dir, "results.json"), JSON.stringify(results, null, 2));
console.log("results:", path.join(dir, "results.json"));
process.exit(failed.length ? 1 : 0);
