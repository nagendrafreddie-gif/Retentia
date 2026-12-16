// Captures the 1440x900 screenshots used by docs/Retentia-Customer-User-Guide.md.
// Signs in to the fictional "Northstar Cloud" workspace as its own users (no impersonation banner):
//   Alex Rivera (Company Admin), Jordan Lee (CSM) and Maya Chen (CEO).
// Usage (app running on BASE_URL, default http://localhost:3000; back up data/retentia.db first):
//   node docs/samples/make-northstar-refresh.mjs --backdate
//   node docs/tools/capture-workspace-screenshots.mjs
// Side effects: imports docs/samples/northstar-weekly-refresh*.xlsx into Northstar Cloud and
// records one CSM sentiment update on Orchid Biosciences.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const PW = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());
const OUT = path.join(process.cwd(), "docs", "screenshots", "workspace");
const SAMPLES = path.join(process.cwd(), "docs", "samples");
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

// Mask any e-mail address that is not fictional demo data (@*.demo) or the seeded platform-owner login (@platform.io).
const redact = () => page.evaluate(() => {
  const re = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, (e) => (/\.demo$/i.test(e) || /@platform\.io$/i.test(e) ? e : "[redacted]@example.com"));
    re.lastIndex = 0;
  }
  for (const el of document.querySelectorAll("input")) if (re.test(el.value) && !/\.demo$/i.test(el.value)) el.value = "[redacted]@example.com";
});
const shot = async (name) => {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(400);
  await redact();
  await page.screenshot({ path: path.join(OUT, name) });
  console.log("captured", name);
};
const go = async (p) => { await page.goto(BASE + p, { waitUntil: "networkidle" }); };
const card = (heading) => page.locator(".card", { has: page.getByRole("heading", { name: heading, exact: true }) });
const scrollTo = async (loc, offset = 24) => {
  await loc.first().evaluate((el, off) => { const y = el.getBoundingClientRect().top + window.scrollY - off; window.scrollTo(0, Math.max(0, y)); }, offset);
  await page.waitForTimeout(250);
};
const signIn = async (email) => {
  await go("/login");
  await page.fill("#email", email);
  await page.fill("#password", PW);
  await page.click("button[type=submit]");
  await page.waitForURL("**/w");
};
const signOut = async () => {
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login**");
};

// ONLY=csm re-runs just the CSM and leader parts (no imports).
const ONLY = process.env.ONLY || "";
let copperleaf = "";
if (ONLY !== "csm") {
// ---------- Part 1: sign-in & security ----------
await context.clearCookies();
await go("/login");
await shot("01-sign-in.png");
await go("/login?reason=session_expired");
await shot("02-session-expired.png");

// ---------- Part 2: Company Admin (Alex Rivera) ----------
await signIn("alex.rivera@northstar.demo");
await go("/w/profile");
await card("Change password").locator("input[name=next]").fill("welcome1");
await shot("03-password-rules.png");

await go("/w/admin/users");
await shot("04-users-and-access.png");
await page.getByRole("link", { name: "Jordan Lee", exact: true }).click();
await page.waitForURL(/\/w\/admin\/users\/\d+$/);
await shot("05-user-detail-access.png");
await go("/w/admin/org");
await shot("06-roles-business-units.png");
await go("/w/admin/metrics");
await shot("07-metric-registry.png");
await go("/w/admin/rules");
await scrollTo(page.getByRole("heading", { name: /^Rules \(/ }));
await shot("08-health-rules.png");
await go("/w/admin/settings");
await shot("09-scoring-schedule.png");

// Excel upload: a file with mistakes first, then the corrected weekly refresh
await go("/w/admin/import");
await page.locator("input[type=file]").setInputFiles(path.join(SAMPLES, "northstar-weekly-refresh-with-errors.xlsx"));
await page.getByRole("heading", { name: "2 · Map columns" }).waitFor();
await scrollTo(page.getByRole("heading", { name: "2 · Map columns" }));
await shot("10-import-column-mapping.png");
await page.getByRole("button", { name: /Import \d+ row/ }).click();
await page.getByText(/Import complete:/).waitFor();
await scrollTo(page.getByRole("heading", { name: "3 · Import" }));
await shot("12-import-validation-errors.png");

await go("/w/admin/import");
await page.locator("input[type=file]").setInputFiles(path.join(SAMPLES, "northstar-weekly-refresh.xlsx"));
await page.getByRole("heading", { name: "2 · Map columns" }).waitFor();
await page.getByRole("button", { name: /Import \d+ row/ }).click();
await page.getByText(/Import complete:/).waitFor();
await scrollTo(page.getByRole("heading", { name: "3 · Import" }));
await shot("13-import-refresh-success.png");

// Dashboard, directory, detail, digest (whole company)
await go("/w");
await shot("14-overview-dashboard.png");
await go("/w/accounts");
await shot("15-account-directory.png");
await page.locator("input[name=q]").fill("");
await page.locator("select[name=status]").selectOption("red");
await page.locator("select[name=bu]").selectOption({ label: "Enterprise" });
await page.getByRole("button", { name: "Filter" }).click();
await page.waitForURL(/status=red/);
await shot("16-account-directory-filtered.png");
await go("/w/accounts");
await page.getByRole("link", { name: "Copperleaf Insurance", exact: true }).click();
await page.waitForURL(/\/w\/accounts\/\d+$/);
copperleaf = new URL(page.url()).pathname;
await shot("17-account-detail-score.png");
await scrollTo(page.getByRole("heading", { name: "Metrics", exact: true }));
await shot("18-account-detail-metrics-audit.png");
await go("/w/digest");
await shot("19-digest-action-report.png");
await scrollTo(page.getByRole("heading", { name: "3 · Stale manual fields" }));
await shot("20-digest-stale-fields.png");
await go("/w/admin/audit");
await shot("21-company-audit-log.png");
await signOut();
}

// ---------- Part 3: CSM (Jordan Lee) ----------
await signIn("jordan.lee@northstar.demo");
await shot("22-csm-overview.png");
await go("/w/accounts");
await page.getByRole("link", { name: "Orchid Biosciences", exact: true }).click();
await page.waitForURL(/\/w\/accounts\/\d+$/);
await scrollTo(page.getByRole("heading", { name: "Metrics", exact: true }));
const row = page.locator("tbody tr").filter({ hasText: "Executive Sponsor Sentiment" });
await row.getByRole("button", { name: /update/ }).click();
await row.locator("select[name=value]").selectOption("Supportive");
await row.locator("input[name=note]").fill("Exec sync with CFO on Dec 11: adoption plan agreed, sponsor re-engaged");
await shot("23-csm-log-intervention.png");
await row.getByRole("button", { name: "Save" }).click();
await page.waitForTimeout(1500);
await go(new URL(page.url()).pathname);
await shot("24-csm-intervention-result.png");
await signOut();

// ---------- Part 4: Leader (Maya Chen, CEO) ----------
await signIn("maya.chen@northstar.demo");
await shot("25-executive-overview.png");
await go("/w/digest");
await shot("26-executive-digest.png");
await signOut();

await browser.close();
console.log("Copperleaf path:", copperleaf);
