// Screenshots for the 16 December 2026 release (security fixes + observation fixes) used in
// docs/Retentia-Platform-Admin-Manual.md and docs/Retentia-Customer-User-Guide.md.
//
//   node node_modules/next/dist/bin/next build      (once, if the build is older than the code)
//   node docs/tools/capture-release-20261216.mjs
//
// Safe by design: the live database is only READ (online backup API) into a scratch folder under
// %TEMP%; a production server runs on port 3400 against that copy; the copy is deleted afterwards.
// In the copy only: companies whose admins are not demo (.demo) addresses are removed, a random
// password (never printed, never saved) is set for the demo users the walkthrough signs in as, and
// the Super Admin's authenticator is cleared so the set-up page can be captured (the key is blurred).
import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { startServer, totp, Database, bcrypt, APP } from "../../tests/security/lib.mjs";

const PORT = Number(process.env.PORT || 3400);
const SCRATCH = path.join(os.tmpdir(), "retentia-docs-20261216");
const LIVE = path.join(APP, "data", "retentia.db");
const SHOTS = { admin: path.join(APP, "docs", "screenshots", "admin"), ws: path.join(APP, "docs", "screenshots", "workspace") };
const PW = "Doc-" + crypto.randomBytes(9).toString("base64url") + "7!"; // scratch only, kept in memory
const SA = "superadmin@platform.io";

// ---------------------------------------------------------------- scratch copy
fs.rmSync(SCRATCH, { recursive: true, force: true });
fs.mkdirSync(SCRATCH, { recursive: true });
const dbPath = path.join(SCRATCH, "retentia.db");
{
  const live = new Database(LIVE, { readonly: true, fileMustExist: true });
  await live.backup(dbPath);
  live.close();
  const up = path.join(path.dirname(LIVE), "uploads");
  if (fs.existsSync(up)) fs.cpSync(up, path.join(SCRATCH, "uploads"), { recursive: true });
  const d = new Database(dbPath);
  d.pragma("foreign_keys = ON");
  // keep only demo companies (every admin on a .demo address)
  const nonDemo = d.prepare(`SELECT DISTINCT tenant_id id FROM users WHERE tenant_id IS NOT NULL AND email NOT LIKE '%.demo'`).all();
  for (const t of nonDemo) d.prepare("DELETE FROM tenants WHERE id = ?").run(t.id);
  d.prepare("DELETE FROM tenants WHERE id NOT IN (SELECT DISTINCT tenant_id FROM users WHERE tenant_id IS NOT NULL)").run();
  d.prepare("DELETE FROM audit_log WHERE actor_email NOT LIKE '%.demo' AND actor_email != ? AND actor_email NOT LIKE 'system%'").run(SA);
  const hash = bcrypt.hashSync(PW, 10);
  d.prepare("UPDATE users SET password_hash = ?, must_change_password = 0").run(hash);
  d.prepare("UPDATE users SET must_change_password = 1 WHERE email = 'maya.chen@northstar.demo'").run();
  d.prepare("UPDATE users SET mfa_enabled = 0, mfa_secret = NULL, mfa_last_step = NULL WHERE is_super_admin = 1").run();
  d.prepare("DELETE FROM sessions").run();
  d.prepare("DELETE FROM login_attempts").run();
  d.close();
}

// a small import file: one name twice, and dates that can be read two ways
const csv = path.join(SCRATCH, "northstar-weekly-refresh.csv");
fs.writeFileSync(csv, [
  "Account Name,Account Owner,Renewal Date,Open Escalations",
  "Vertex Freight Systems,jordan.lee@northstar.demo,03/04/2027,2",
  "Quantica Labs,jordan.lee@northstar.demo,15/05/2027,0",
  "Vertex Freight Systems,jordan.lee@northstar.demo,03/04/2027,3",
  "Nimbus Payroll,sofia.martinez@northstar.demo,07/08/2027,1",
].join("\n"));

const server = await startServer(dbPath, PORT, { RETENTIA_RETENTION_SCHEDULE: "off" });
const BASE = server.base;
console.log("scratch server on", BASE);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, timezoneId: "Asia/Kolkata" });
await context.addInitScript(() => {
  const css = "nextjs-portal{display:none!important} [data-mfa-secret]{filter:blur(6px)} a[href^='otpauth:']{filter:blur(4px)}";
  const add = () => { const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); };
  if (document.head) add(); else document.addEventListener("DOMContentLoaded", add);
});
let page = await context.newPage();
page.setDefaultTimeout(20000);

const redact = () => page.evaluate(() => {
  const re = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  const keep = (e) => /\.demo$/i.test(e) || /@platform\.io$/i.test(e);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, (e) => (keep(e) ? e : "[redacted]@example.com"));
    re.lastIndex = 0;
  }
});
const shot = async (dir, name, opts = {}) => {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(400);
  await redact();
  await page.screenshot({ path: path.join(SHOTS[dir], name), ...opts });
  console.log("captured", dir, name);
};
const go = (p) => page.goto(BASE + p, { waitUntil: "networkidle" });
const card = (heading) => page.locator(".card", { has: page.getByRole("heading", { name: heading }) }).first();
const top = async (loc, off = 16) => {
  await loc.first().evaluate((el, o) => window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - o)), off);
  await page.waitForTimeout(250);
};
const signIn = async (email) => {
  await context.clearCookies();
  await go("/login");
  await page.fill("#email", email);
  await page.fill("#password", PW);
  await page.click("button[type=submit]");
};
const tenantId = (name) => { const d = new Database(dbPath, { readonly: true }); const r = d.prepare("SELECT id FROM tenants WHERE name = ?").get(name); d.close(); return r.id; };

try {
  // ============================================================ sign-in security
  // lockout after 5 wrong passwords (Northstar's Priya Nair)
  await context.clearCookies();
  await go("/login");
  for (let i = 0; i < 5; i++) {
    await page.fill("#email", "priya.nair@northstar.demo");
    await page.fill("#password", "wrong-password-" + i);
    await page.click("button[type=submit]");
    await page.locator("form").getByText(/Invalid email or password|Too many failed/).first().waitFor();
    await page.waitForTimeout(300);
  }
  await page.fill("#password", "x");
  await page.click("button[type=submit]");
  await page.getByText(/Too many failed sign-in attempts/).waitFor();
  await shot("admin", "30-login-locked.png");

  // first sign-in: choose your own password
  await signIn("maya.chen@northstar.demo");
  await page.waitForURL("**/set-password");
  await page.fill("#next", "short");
  await shot("admin", "31-set-password.png");

  // Super Admin: password, then authenticator set-up (key blurred), then the code
  await signIn(SA);
  await page.waitForURL("**/mfa");
  await shot("admin", "32-mfa-setup.png");
  const secret = await page.locator("[data-mfa-secret]").getAttribute("data-mfa-secret");
  await page.fill("#code", totp(secret).code);
  await page.click("button[type=submit]");
  await page.waitForURL("**/platform");

  // ============================================================ Platform Console
  // onboarding form: plan tiers set the seat range, delete-after period
  await page.locator("input[name=name]").first().fill("Orbit Health Demo");
  await page.selectOption("#new-tier", "Growth");
  await page.fill("#new-retention", "30");
  await page.locator("input[name=admin_name]").fill("Lena Ortiz");
  await page.locator("input[name=admin_email]").fill("lena.ortiz@orbithealth.demo");
  await shot("admin", "33-onboard-plan-retention.png", { clip: { x: 0, y: 0, width: 1440, height: 520 } });
  await page.getByRole("button", { name: "Create company" }).click();
  await page.getByText(/Created Orbit Health Demo/).waitFor();

  // Acme Cloud Corp: profile & plan with retention, Company Admin inline edit
  const acme = tenantId("Acme Cloud Corp");
  await go(`/platform/tenants/${acme}`);
  await shot("admin", "34-tenant-detail-plan-retention.png");
  const admins = card("Company Admins");
  await admins.locator("summary").first().click();
  await top(admins);
  await shot("admin", "35-company-admin-edit.png");

  // Orbit Health Demo: suspend -> deletion date; delete now
  const orbit = tenantId("Orbit Health Demo");
  await go(`/platform/tenants/${orbit}`);
  const suspend = page.getByRole("button", { name: /Suspend company/ });
  await suspend.click();
  await page.getByRole("button", { name: /Click again to confirm/ }).click();
  await page.getByText(/will be deleted on|deleted on/).first().waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await shot("admin", "36-tenant-suspended-deletion-date.png", { clip: { x: 0, y: 0, width: 1440, height: 420 } });
  const del = card("Delete company and all its data now");
  await del.locator("#confirm-name").fill("Orbit Health Demo");
  await top(del, 120);
  await shot("admin", "37-delete-company-now.png");
  await del.getByRole("button", { name: "Back up and delete now" }).click();
  await page.waitForURL("**/platform?deleted=*", { timeout: 120000 });
  await shot("admin", "38-company-deleted.png", { clip: { x: 0, y: 0, width: 1440, height: 300 } });

  // Platform Audit Log: filters apply on their own, Clear
  await go("/platform/audit");
  await page.locator("input[name=q]").fill("tenant.purge");
  await page.waitForURL(/q=tenant\.purge/);
  await page.waitForTimeout(600);
  await shot("admin", "39-platform-audit-purge.png", { clip: { x: 0, y: 0, width: 1440, height: 460 } });

  // ============================================================ Company workspace (Northstar, Client Admin)
  await signIn("alex.rivera@northstar.demo");
  await page.waitForURL("**/w");

  // required-field marks on Add user
  await go("/w/admin/users");
  await top(card("Add user"), 80);
  await shot("ws", "51-required-fields.png", { clip: { x: 0, y: 0, width: 1440, height: 520 } });

  // Accounts: filters apply on their own
  await go("/w/accounts");
  await page.selectOption("select[name=owner]", { label: "Sofia Martinez" });
  await page.waitForURL(/owner=/);
  await page.waitForTimeout(600);
  await shot("ws", "52-accounts-filter-auto.png", { clip: { x: 0, y: 0, width: 1440, height: 640 } });

  // bulk reassignment: tick three of Sofia's accounts
  const boxes = page.locator('input[type=checkbox][name=ids]');
  for (let i = 0; i < 3; i++) await boxes.nth(i).check();
  await page.selectOption("#bulk-owner", { label: "Jordan Lee" });
  await shot("ws", "53-bulk-reassign-bar.png", { clip: { x: 0, y: 0, width: 1440, height: 640 } });
  await page.getByRole("button", { name: "Reassign" }).click();
  await page.getByText(/Reassigned 3 account\(s\) to Jordan Lee/).waitFor();
  await shot("ws", "54-bulk-reassign-done.png", { clip: { x: 0, y: 0, width: 1440, height: 640 } });

  // Transfer, then Delete user (Sofia Martinez)
  const ns = tenantId("Northstar Cloud");
  const sofia = (() => { const d = new Database(dbPath, { readonly: true }); const r = d.prepare("SELECT id FROM users WHERE email = 'sofia.martinez@northstar.demo'").get(); d.close(); return r.id; })();
  void ns;
  await go(`/w/admin/users/${sofia}`);
  const transfer = card("Transfer accounts & direct reports");
  await top(transfer, 80);
  await shot("ws", "55-user-delete-blocked.png");
  await transfer.locator("#successor").selectOption({ index: 1 }); // reporting manager, listed first
  await shot("ws", "56-user-transfer.png");
  await transfer.getByRole("button", { name: "Transfer" }).click();
  await page.getByText(/Transferred|moved|Moved/).first().waitFor();
  await page.reload({ waitUntil: "networkidle" });
  const delCard = card("Delete user");
  await delCard.locator("#del-reason").selectOption("Employee exit");
  await delCard.locator("#del-confirm").fill("sofia.martinez@northstar.demo");
  await top(delCard, 80);
  await shot("ws", "57-user-delete.png");
  await delCard.getByRole("button", { name: "Delete user" }).click();
  await page.waitForURL("**/w/admin/users?deleted=*", { timeout: 120000 });
  await shot("ws", "58-user-deleted.png", { clip: { x: 0, y: 0, width: 1440, height: 420 } });

  // Import: duplicate names and ambiguous dates are shown, never guessed or merged
  await go("/w/admin/import");
  await page.setInputFiles("input[type=file]", csv);
  await page.getByTestId("duplicates").waitFor();
  await top(page.getByText(/How are dates written in this file/), 120);
  await shot("ws", "59-import-date-order-duplicates.png");
  await page.getByLabel("Date order in this file").selectOption("dmy");
  await page.getByRole("button", { name: "Keep the last row of each" }).click();
  await page.waitForTimeout(300);
  await shot("ws", "60-import-choices-made.png");
} finally {
  await browser.close();
  await server.stop();
  await new Promise((r) => setTimeout(r, 1500));
  if (!process.env.KEEP) fs.rmSync(SCRATCH, { recursive: true, force: true });
}
console.log("done");
