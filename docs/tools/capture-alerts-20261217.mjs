// Screenshots for the 17 December 2026 features (recommended actions, metric categories, alerts,
// score-drop alerts) used in the Customer User Guide, the Platform Admin Manual and the blueprint.
//
//   node node_modules/next/dist/bin/next build      (once, if the build is older than the code)
//   node docs/tools/capture-alerts-20261217.mjs
//
// Safe by design, like capture-release-20261216.mjs: the live database is only READ (online backup
// API) into a scratch folder under %TEMP%; a production server runs on port 3410+ against that copy;
// the copy is deleted afterwards. In the copy only: non-demo companies are removed, a random
// password (never printed, never saved) is set for the demo users, Northstar Cloud's metrics get
// categories, its rules get recommended actions, a score-drop rule is added and one account gets an
// older, higher score so the score-drop alert has something to show.
import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { startServer, Database, bcrypt, APP } from "../../tests/security/lib.mjs";

const PORT = Number(process.env.PORT || 3420);
const SCRATCH = path.join(os.tmpdir(), "retentia-docs-20261217");
const LIVE = path.join(APP, "data", "retentia.db");
const WS = path.join(APP, "docs", "screenshots", "workspace");
const PW = "Doc-" + crypto.randomBytes(9).toString("base64url") + "7!"; // scratch only, kept in memory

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
  const nonDemo = d.prepare(`SELECT DISTINCT tenant_id id FROM users WHERE tenant_id IS NOT NULL AND email NOT LIKE '%.demo'`).all();
  for (const t of nonDemo) d.prepare("DELETE FROM tenants WHERE id = ?").run(t.id);
  d.prepare("DELETE FROM tenants WHERE id NOT IN (SELECT DISTINCT tenant_id FROM users WHERE tenant_id IS NOT NULL)").run();
  d.prepare("DELETE FROM audit_log WHERE actor_email NOT LIKE '%.demo' AND actor_email NOT LIKE 'system%'").run();
  d.prepare("UPDATE users SET password_hash = ?, must_change_password = 0").run(bcrypt.hashSync(PW, 10));
  d.prepare("DELETE FROM sessions").run();
  d.prepare("DELETE FROM login_attempts").run();
  d.prepare("DELETE FROM alerts").run();
  d.prepare("DELETE FROM app_meta WHERE key LIKE 'rescore:%'").run();

  const ns = d.prepare("SELECT id FROM tenants WHERE name = 'Northstar Cloud'").get().id;
  const cat = { "ARR": "commercial", "Client Attrition Risk": "sentiment", "Days to Renewal": "commercial", "Executive Sponsor Sentiment": "engagement", "Open Escalations": "operational", "Product Adoption": "adoption" };
  for (const [n, c] of Object.entries(cat)) d.prepare("UPDATE metrics SET category = ? WHERE tenant_id = ? AND name = ?").run(c, ns, n);
  const rec = {
    "Churn risk: attrition spike with weak adoption or a cold sponsor": "Book an executive save call this week and agree a written recovery plan with the sponsor.",
    "Renewal crunch: renewing within 90 days on weak adoption": "Start the renewal plan now: run an adoption workshop and confirm the decision-maker.",
    "Executive sponsor has gone cold": "Ask your manager to reach out to the sponsor and schedule an executive business review.",
    "Low product adoption": "Run a usage review with the champion and plan training for the unused features.",
    "High-value account under-adopted": "Offer a success plan with monthly adoption targets for this high-value account.",
    "Multiple open escalations": "Hold a joint review with Support and agree a fix date for every open escalation.",
  };
  for (const [n, r] of Object.entries(rec)) d.prepare("UPDATE rules SET recommendation = ? WHERE tenant_id = ? AND name = ?").run(r, ns, n);
  const maxSort = d.prepare("SELECT COALESCE(MAX(sort_order),0) m FROM rules WHERE tenant_id = ?").get(ns).m;
  d.prepare(`INSERT INTO rules (tenant_id, name, condition_json, points, flag, active, sort_order, recommendation, raise_alert, kind, drop_points, lookback_days)
             VALUES (?, 'Sharp health drop: 20+ points in 7 days', '{"type":"group","op":"AND","children":[]}', 0, 'red', 1, ?, 'Investigate adoption and support issues; schedule a recovery call within 48 hours.', 1, 'score_drop', 20, 7)`).run(ns, maxSort + 1);
  // Lumen Logistics was 75 three days ago (scratch copy only), so today's score is a 55-point drop
  const lumen = d.prepare("SELECT id FROM accounts WHERE tenant_id = ? AND name = 'Lumen Logistics'").get(ns).id;
  d.prepare("INSERT INTO score_history (tenant_id, account_id, score, status, recorded_at) VALUES (?, ?, 75, 'yellow', datetime('now','-3 days'))").run(ns, lumen);
  d.close();
}

const server = await startServer(dbPath, PORT, { RETENTIA_RETENTION_SCHEDULE: "off" });
const BASE = server.base;
console.log("scratch server on", BASE);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, timezoneId: "Asia/Kolkata" });
await context.addInitScript(() => {
  const add = () => { const s = document.createElement("style"); s.textContent = "nextjs-portal{display:none!important}"; document.head.appendChild(s); };
  if (document.head) add(); else document.addEventListener("DOMContentLoaded", add);
});
const page = await context.newPage();
page.setDefaultTimeout(30000);
const shot = async (name, opts = {}) => {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(WS, name), ...opts });
  console.log("captured", name);
};
const go = (p) => page.goto(BASE + p, { waitUntil: "networkidle" });
const top = async (loc, off = 16) => {
  await loc.first().evaluate((el, o) => window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - o)), off);
  await page.waitForTimeout(300);
};
const h2 = (t) => page.locator("h2", { hasText: t });
const signIn = async (email) => {
  await context.clearCookies();
  await go("/login");
  await page.fill("#email", email);
  await page.fill("#password", PW);
  await page.click("button[type=submit]");
  await page.waitForURL("**/w**");
};

try {
  await signIn("alex.rivera@northstar.demo");
  await go("/w"); // first request of the day rescores the company and opens its alerts

  // Health Rules: recommendation + alert on each rule, the score-drop rule, its editor
  await go("/w/admin/rules");
  await shot("64-rules-recommendations-alerts.png");
  const dropRow = page.locator("div", { has: page.getByText("Sharp health drop: 20+ points in 7 days", { exact: true }) }).filter({ has: page.getByRole("button", { name: "Edit" }) }).last();
  await dropRow.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("radiogroup", { name: "Rule type" }).last().waitFor();
  await top(page.getByRole("radiogroup", { name: "Rule type" }).last(), 160);
  await shot("65-rule-editor-score-drop.png");
  // a metric rule's editor: recommendation + raise-alert box
  await go("/w/admin/rules");
  const churn = page.locator("div", { has: page.getByText("Churn risk: attrition spike with weak adoption or a cold sponsor", { exact: true }) }).filter({ has: page.getByRole("button", { name: "Edit" }) }).last();
  await churn.getByRole("button", { name: "Edit" }).click();
  const rec = page.getByText("Raise an alert when this rule fires").last();
  await rec.waitFor();
  await top(rec, 420);
  await shot("66-rule-editor-recommendation.png");

  // Metric Registry: category column and the Category select
  await go("/w/admin/metrics");
  await shot("67-metrics-categories.png");
  const pa = page.locator("div", { has: page.getByText("Product Adoption", { exact: true }) }).filter({ has: page.getByRole("button", { name: "Edit" }) }).last();
  await pa.getByRole("button", { name: "Edit" }).click();
  const catSel = page.locator("select[name=category]").last();
  await catSel.waitFor();
  await top(catSel, 260);
  await shot("68-metric-category-select.png");

  // Dashboard: Open alerts tile and Health drivers by category
  await go("/w/dashboard");
  await shot("69-dashboard-open-alerts-tile.png", { clip: { x: 0, y: 0, width: 1440, height: 420 } });
  await top(h2("Health drivers by category"), 90);
  await shot("70-dashboard-drivers-by-category.png");

  // Alerts page
  await go("/w/alerts");
  await shot("71-alerts-page.png");
  const first = page.locator("tr[data-alert-id]").first();
  await first.getByRole("button", { name: "Acknowledge" }).click();
  await page.waitForTimeout(1500);
  await go("/w/alerts");
  const second = page.locator("tr[data-alert-id]").nth(1);
  await second.getByRole("button", { name: "Resolve…" }).click();
  await second.locator("select[name=resolution_type]").selectOption("Recovered");
  await second.locator("textarea[name=notes]").fill("Recovery call held; adoption plan agreed with the champion.");
  await top(second, 200);
  await shot("72-alert-resolve-form.png");
  await second.getByRole("button", { name: "Resolve…" }).click(); // close without saving
  const third = page.locator("tr[data-alert-id]").nth(2);
  await third.getByRole("button", { name: "Suppress…" }).click();
  await third.locator("select[name=reason]").selectOption("Planned change");
  await third.locator("textarea[name=notes]").fill("Customer is migrating data this month; usage will dip until it finishes.");
  await top(third, 200);
  await shot("73-alert-suppress-form.png");

  // Account page: drivers by category, recommended action, trend alert, Alerts section
  await go("/w/accounts");
  await page.getByRole("link", { name: "Lumen Logistics" }).first().click();
  await page.waitForURL("**/w/accounts/*");
  await top(h2("Health score explained"), 16);
  await shot("74-account-explained-categories.png");
  await top(h2("Alerts"), 16);
  await shot("75-account-alerts-section.png");

  // Digest: recommended actions and open alerts
  await go("/w/digest");
  await top(h2("1 · Red / Amber accounts and score drops"), 16);
  await shot("76-digest-recommended-actions.png");
  await top(h2("2 · Open alerts"), 16);
  await shot("77-digest-open-alerts.png");
} finally {
  await browser.close();
  await server.stop();
  await new Promise((r) => setTimeout(r, 1500));
  if (!process.env.KEEP) fs.rmSync(SCRATCH, { recursive: true, force: true });
}
console.log("done");
