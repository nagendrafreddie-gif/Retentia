// Captures the 1440x900 screenshots used by docs/Retentia-Platform-Admin-Manual.md.
// Walks the fictional "Acme Cloud Corp" onboarding end to end against a running app.
// Usage (app running on BASE_URL, default http://localhost:3000):
//   node docs/samples/make-acme-sample.mjs
//   node docs/tools/capture-admin-screenshots.mjs
// Creates the demo tenant "Acme Cloud Corp" (users @acmecloud.demo). Back up data/retentia.db first.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const EMAIL = process.env.SA_EMAIL || "superadmin@platform.io";
const PASSWORD = (process.env.SA_PASSWORD ?? (() => { throw new Error("Set SA_PASSWORD: there are no built-in demo passwords any more"); })());
const OUT = path.join(process.cwd(), "docs", "screenshots", "admin");
const XLSX_FILE = path.join(process.cwd(), "docs", "samples", "acme-cloud-corp-accounts.xlsx");
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
// Hide the Next.js dev-mode indicator so screenshots look like production.
await context.addInitScript(() => {
  const css = "nextjs-portal{display:none!important}";
  const add = () => { const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); };
  if (document.head) add(); else document.addEventListener("DOMContentLoaded", add);
});
const page = await context.newPage();
page.setDefaultTimeout(20000);

// Redact any e-mail address that is not fictional demo data (@*.demo) or the platform login,
// so real customer/operator addresses never end up in documentation.
const redact = () => page.evaluate(() => {
  const re = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  const keep = (e) => /\.demo$/i.test(e) || /@platform\.io$/i.test(e);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, (e) => (keep(e) ? e : "[redacted]@example.com"));
    re.lastIndex = 0;
  }
});
const shot = async (name, opts = {}) => {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(350);
  await redact();
  await page.screenshot({ path: path.join(OUT, name), ...opts });
  console.log("captured", name);
};
const go = async (p) => { await page.goto(BASE + p, { waitUntil: "networkidle" }); };
const card = (heading) => page.locator(".card", { has: page.getByRole("heading", { name: heading, exact: true }) });
// Scroll so the element sits near the top of the viewport (below the sticky impersonation banner).
const scrollTo = async (loc) => {
  await loc.first().evaluate((el) => { const y = el.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo(0, Math.max(0, y)); });
  await page.waitForTimeout(200);
};

// ---------- 1. Login & session expiry ----------
await go("/login");
await shot("01-login.png");
await go("/login?reason=session_expired");
await shot("02-login-session-expired.png");
await page.fill("#email", EMAIL);
await page.fill("#password", "wrong-password");
await page.click("button[type=submit]");
await page.getByRole("alert").waitFor();
await shot("03-login-invalid-credentials.png");
await page.fill("#password", PASSWORD);
await page.click("button[type=submit]");
await page.waitForURL("**/platform");

// ---------- 2. Platform overview ----------
await shot("04-platform-overview.png");

// ---------- 3. Create Acme Cloud Corp ----------
const onboard = card("Onboard a new company");
await onboard.locator("input[name=name]").fill("Acme Cloud Corp");
await onboard.locator("select[name=plan_tier]").selectOption("Growth");
await onboard.locator("input[name=seat_limit]").fill("15");
await onboard.locator("input[name=admin_name]").fill("Rachel Kim");
await onboard.locator("input[name=admin_email]").fill("rachel.kim@acmecloud.demo");
await onboard.locator("input[name=admin_password]").fill("acme2026");
await shot("05-create-tenant-weak-password.png");
// try to submit: the browser blocks it (custom validity) and nothing is created
await onboard.getByRole("button", { name: "Create company" }).click();
const validity = await onboard.locator("input[name=admin_password]").evaluate((el) => el.validationMessage);
console.log("native validation message:", validity);
await onboard.locator("input[name=admin_password]").fill("Acme@Onboard2026");
await shot("06-create-tenant-strong-password.png");
await onboard.getByRole("button", { name: "Create company" }).click();
await onboard.locator("p.text-emerald-700").waitFor();
await shot("07-create-tenant-success.png");
// duplicate email error
await onboard.locator("input[name=name]").fill("Acme Cloud Corp EU");
await onboard.locator("input[name=admin_name]").fill("Rachel Kim");
await onboard.locator("input[name=admin_email]").fill("rachel.kim@acmecloud.demo");
await onboard.getByRole("button", { name: "Create company" }).click();
await onboard.locator("p.text-rose-600").waitFor();
await shot("08-create-tenant-duplicate-email.png");
await page.reload({ waitUntil: "networkidle" });
await scrollTo(page.locator("table"));
await shot("09-tenant-directory.png");

// ---------- 4. Tenant detail ----------
await page.getByRole("link", { name: "Acme Cloud Corp", exact: true }).click();
await page.waitForURL(/\/platform\/tenants\/\d+$/);
const tenantUrl = new URL(page.url()).pathname;
await shot("10-tenant-detail.png");
const profile = card("Company profile & plan");
await profile.locator("input[name=seat_limit]").fill("20");
await profile.getByRole("button", { name: "Save" }).click();
await profile.getByText("Saved.").waitFor();
await shot("11-tenant-plan-saved.png");
const admins = card("Company Admins");
const createAdmin = admins.locator("form", { has: page.getByRole("button", { name: "Create admin" }) });
await createAdmin.locator("input[name=name]").fill("Daniel Ortiz");
await createAdmin.locator("input[name=email]").fill("daniel.ortiz@acmecloud.demo");
await createAdmin.getByRole("button", { name: "Create admin" }).click();
await createAdmin.locator("p.text-emerald-700").waitFor();
await scrollTo(admins);
await shot("12-tenant-company-admin-created.png");
// arm (but do not confirm) the two-step Suspend button
await page.evaluate(() => window.scrollTo(0, 0));
await page.getByRole("button", { name: "Suspend company" }).click();
await shot("13-tenant-suspend-confirm.png");
await page.waitForTimeout(4300); // let the arm time out: nothing is suspended

// ---------- 5. Impersonation ----------
await page.getByRole("button", { name: "Inspect workspace →" }).click();
await page.waitForURL("**/w");
await shot("14-impersonation-overview.png");

await go("/w/admin/org");
const roles = card("Roles");
await roles.locator("input[name=name]").first().fill("Executive / CXO, VP of Customer Success, CSM");
await roles.getByRole("button", { name: "Add" }).click();
await roles.getByText("Added 3 role(s).").waitFor();
const bus = card("Business Units / Teams");
await bus.locator("input[name=name]").first().fill("Enterprise, Mid-Market");
await bus.getByRole("button", { name: "Add" }).click();
await bus.getByText("Added 2 business unit(s).").waitFor();
await page.reload({ waitUntil: "networkidle" });
await shot("15-impersonation-roles-bus.png");

await go("/w/admin/users");
const addUser = async (name, email, role, bu, mgr) => {
  const f = card("Add user");
  await f.locator("input[name=name]").fill(name);
  await f.locator("input[name=email]").fill(email);
  await f.locator("select[name=role_id]").selectOption({ label: role });
  if (bu) await f.locator("select[name=bu_id]").selectOption({ label: bu });
  if (mgr) {
    const opt = await f.locator("select[name=reports_to] option", { hasText: mgr }).first().getAttribute("value");
    await f.locator("select[name=reports_to]").selectOption(opt);
  }
  await f.getByRole("button", { name: "Add user" }).click();
  await f.locator("p.text-emerald-700", { hasText: email }).waitFor();
};
await addUser("Thomas Grant", "thomas.grant@acmecloud.demo", "Executive / CXO", null, null);
await page.reload({ waitUntil: "networkidle" });
await addUser("Elena Park", "elena.park@acmecloud.demo", "VP of Customer Success", null, "Thomas Grant");
await page.reload({ waitUntil: "networkidle" });
await addUser("Marcus Webb", "marcus.webb@acmecloud.demo", "CSM", "Enterprise", "Elena Park");
await page.reload({ waitUntil: "networkidle" });
// last user: show the filled form + generated password result
const f = card("Add user");
await f.locator("input[name=name]").fill("Aisha Patel");
await f.locator("input[name=email]").fill("aisha.patel@acmecloud.demo");
await f.locator("select[name=role_id]").selectOption({ label: "CSM" });
await f.locator("select[name=bu_id]").selectOption({ label: "Mid-Market" });
{
  const opt = await f.locator("select[name=reports_to] option", { hasText: "Elena Park" }).first().getAttribute("value");
  await f.locator("select[name=reports_to]").selectOption(opt);
}
await f.getByRole("button", { name: "Add user" }).click();
await f.locator("p.text-emerald-700", { hasText: "aisha.patel" }).waitFor();
await shot("16-impersonation-add-user.png");
await page.reload({ waitUntil: "networkidle" });
await scrollTo(card("Reporting hierarchy"));
await shot("17-impersonation-hierarchy.png");

await go("/w/admin/import");
await page.locator("input[type=file]").setInputFiles(XLSX_FILE);
await page.getByRole("heading", { name: "2 · Map columns" }).waitFor();
await scrollTo(page.getByRole("heading", { name: "2 · Map columns" }));
await shot("18-impersonation-import-mapping.png");
await page.getByRole("button", { name: /Import \d+ row/ }).click();
await page.waitForFunction(() => !document.body.innerText.includes("Importing…"));
await page.waitForTimeout(800);
await scrollTo(page.getByRole("heading", { name: "3 · Import" }));
await shot("19-impersonation-import-result.png");

await go("/w");
await shot("20-impersonation-overview-scored.png");
await go("/w/accounts");
await shot("21-impersonation-accounts.png");
await go("/w/admin/audit");
await shot("22-impersonation-company-audit.png");

// ---------- 6. Exit ----------
await page.getByRole("button", { name: "Exit to Platform Console" }).click();
await page.waitForURL("**/platform");
await scrollTo(page.locator("table"));
await shot("23-exit-to-platform.png");

// ---------- 7. Audit & settings ----------
await go("/platform/audit");
await shot("24-platform-audit-log.png");
const tenantId = tenantUrl.split("/").pop();
await go(`/platform/audit?tenant=${tenantId}&q=tenant.`);
await shot("25-platform-audit-filtered.png");
await go("/platform/settings");
await shot("26-platform-settings.png");
await card("Change password").locator("input[name=next]").fill("newpass1");
await shot("27-platform-settings-password-policy.png");

await browser.close();
console.log("tenant path:", tenantUrl);
