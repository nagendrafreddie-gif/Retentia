// Captures the screenshots for the Dec 2026 GTM features in docs/Retentia-Customer-User-Guide.md:
// clickable KPI cards, Amber status, Renewal Date auto-calc, Business Unit hierarchy, Dashboard + PDF,
// top-right avatar header, My profile and the user country field.
// Run AFTER capture-workspace-screenshots.mjs, against the same Northstar Cloud demo data:
//   node docs/tools/capture-gtm-screenshots.mjs        (BASE_URL defaults to http://localhost:3000)
// Side effects (Northstar Cloud only): adds units Global HQ / Germany Operations / Germany IT Division,
// nests Enterprise and Mid-Market under Global HQ, moves two accounts into the German units, sets
// Alex Rivera's profile + avatar and a few users' countries. Use a scratch copy of the database.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const PW = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());
const OUT = path.join(process.cwd(), "docs", "screenshots", "workspace");
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await context.addInitScript(() => {
  const css = "nextjs-portal{display:none!important}";
  const add = () => { const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); };
  if (document.head) add(); else document.addEventListener("DOMContentLoaded", add);
});
const page = await context.newPage();
page.setDefaultTimeout(20000);
const shot = async (name, opts = {}) => {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, name), ...opts });
  console.log("captured", name);
};
const go = async (p) => { await page.goto(BASE + p, { waitUntil: "networkidle" }); };
const card = (heading) => page.locator(".card", { has: page.getByRole("heading", { name: heading, exact: true }) });
const scrollTo = async (loc, offset = 24) => {
  await loc.first().evaluate((el, off) => { const y = el.getBoundingClientRect().top + window.scrollY - off; window.scrollTo(0, Math.max(0, y)); }, offset);
  await page.waitForTimeout(250);
};
// pick an <option> by the unit name it shows (child units are indented with "└ ")
const selectUnit = async (select, unit) => {
  const opts = await select.locator("option").evaluateAll((os) => os.map((o) => ({ v: o.value, t: o.textContent.replace(/[\s └]+/g, " ").trim() })));
  const hit = opts.find((o) => o.t === unit);
  if (!hit) throw new Error(`No option for unit ${unit}`);
  await select.selectOption(hit.v);
};
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

await go("/login");
await page.fill("#email", "alex.rivera@northstar.demo");
await page.fill("#password", PW);
await page.click("button[type=submit]");
await page.waitForURL("**/w");

// ---------- header placeholder (no photo yet) ----------
await shot("27-header-initials.png", { clip: { x: 1040, y: 0, width: 400, height: 56 } });

// ---------- Business Unit hierarchy ----------
await go("/w/admin/org");
const newBu = async (name, parent, country, sector) => {
  await page.fill("#bu-new-name", name);
  if (parent) await selectUnit(page.locator("#bu-new-parent"), parent); else await page.selectOption("#bu-new-parent", "");
  await page.selectOption("#bu-new-country", country ?? "");
  await page.fill("#bu-new-sector", sector ?? "");
  await page.getByRole("button", { name: "Add unit" }).click();
  await page.getByText(/Added 1 business unit/).waitFor();
  await page.reload({ waitUntil: "networkidle" });
};
await newBu("Global HQ", null, "United States", "Pharma");
await newBu("Germany Operations", "Global HQ", "Germany", "Automobile");
await newBu("Germany IT Division", "Germany Operations", "Germany", "IT Sector");
// nest the existing units under Global HQ
for (const unit of ["Enterprise", "Mid-Market"]) {
  const row = page.locator("tr", { has: page.locator("span.font-medium", { hasText: new RegExp(`^${unit}$`) }) });
  await row.locator("summary").click();
  await selectUnit(row.locator("select[name=parent_bu_id]"), "Global HQ");
  await row.locator("select[name=country]").selectOption("United States");
  await row.locator("input[name=industry_sector]").fill("SaaS / Software");
  await row.getByRole("button", { name: "Save unit" }).click();
  await row.getByText("Saved.").waitFor();
  await page.reload({ waitUntil: "networkidle" });
}
await scrollTo(card("Internal Business Units / Teams"), 70);
await shot("28-bu-hierarchy.png");
// open one editor to show the parent / country / sector fields
const git = page.locator("tr", { has: page.locator("span.font-medium", { hasText: /^Germany IT Division$/ }) });
await git.locator("summary").click();
await scrollTo(git, 160);
await shot("29-bu-edit-subunit.png");

// move two accounts into the German sub-units (through the Edit account dialog)
await go("/w/accounts");
const names = (await page.locator("tbody tr td:first-child a").allInnerTexts()).slice(-3);
for (const [i, acc] of names.slice(0, 2).entries()) {
  await go("/w/accounts");
  await page.getByRole("link", { name: acc, exact: true }).click();
  await page.waitForURL(/\/w\/accounts\/\d+$/);
  await page.getByRole("button", { name: "Edit account" }).click();
  await selectUnit(page.locator("select[name=bu_id]"), i === 0 ? "Germany Operations" : "Germany IT Division");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByText(/Saved \d+ change|No changes/).waitFor();
}

// ---------- Overview: clickable KPI cards ----------
await go("/w");
await page.locator("a.card", { hasText: "Amber" }).hover();
await shot("30-overview-kpi-cards.png");
await page.locator("a.card", { hasText: "Amber" }).click();
await page.waitForURL(/status=amber/);
await shot("31-accounts-from-amber-card.png");
await go("/w");
await page.locator("a.card", { hasText: "Renewals" }).click();
await page.waitForURL(/renewal=\d+d/);
await shot("32-accounts-renewals-filter.png");
// Global HQ roll-up filter
await go("/w/accounts");
await selectUnit(page.locator("select[name=bu]"), "Global HQ");
await page.getByRole("button", { name: "Filter" }).click();
await page.waitForURL(/bu=\d+/);
await shot("33-accounts-bu-rollup.png");

// ---------- New account: Renewal Date -> Days to Renewal ----------
await go("/w/accounts");
await page.getByRole("button", { name: "+ New account" }).click();
await page.locator("input[name=name]").fill("Bluefin Analytics");
const d = new Date(); d.setDate(d.getDate() + 75);
await page.locator("#renewal_date").fill(iso(d));
await page.waitForTimeout(300);
await shot("34-new-account-renewal-autocalc.png");
await page.getByRole("button", { name: "Close" }).click();

// ---------- Dashboard ----------
await go("/w/dashboard");
await shot("35-dashboard-top.png");
await scrollTo(page.getByRole("heading", { name: "Renewal pipeline & risk horizon" }), 80);
await shot("36-dashboard-bottom.png");
await page.emulateMedia({ media: "print" });
await page.evaluate(() => window.scrollTo(0, 0));
await page.setViewportSize({ width: 1123, height: 794 }); // A4 landscape at 96 dpi
await shot("37-dashboard-pdf-preview.png");
await page.pdf({ path: path.join(process.cwd(), "docs", "samples", "northstar-dashboard-export.pdf"), format: "A4", landscape: true, printBackground: true, preferCSSPageSize: true });
await page.emulateMedia({ media: "screen" });
await page.setViewportSize({ width: 1440, height: 900 });

// ---------- My profile ----------
await go("/w/profile");
await scrollTo(card("Profile photo & avatar"), 70);
await page.getByRole("button", { name: "Use Female avatar 2" }).click();
await page.getByText("Avatar updated.").waitFor();
await shot("38-profile-avatar.png");
const det = card("Personal & employment details");
await det.locator("#p-designation").fill("Head of Revenue Operations");
await det.locator("#p-joining").fill("2021-04-12");
await det.locator("#p-dob").fill("1990-06-18");
await det.locator("#p-gender").selectOption("Female");
await det.locator("#p-country").selectOption("United States");
await det.getByRole("button", { name: "Save details" }).click();
await det.getByText("Profile saved.").waitFor();
await page.reload({ waitUntil: "networkidle" });
await scrollTo(card("Personal & employment details"), 70);
await shot("39-profile-details.png");
await page.evaluate(() => window.scrollTo(0, 0));
await shot("40-header-avatar.png", { clip: { x: 1040, y: 0, width: 400, height: 56 } });

// ---------- Users & Access: country ----------
await go("/w/admin/users");
await page.getByRole("link", { name: "Jordan Lee", exact: true }).click();
await page.waitForURL(/\/w\/admin\/users\/\d+$/);
await page.locator("#user-country").selectOption("India");
await page.locator("input[name=designation]").fill("Enterprise CSM");
await card("Profile & reporting line").getByRole("button", { name: "Save", exact: true }).click();
await card("Profile & reporting line").getByText("Saved.").waitFor();
await scrollTo(card("Profile & reporting line"), 70);
await shot("41-user-country.png");

await browser.close();
