// Real mobile-viewport captures of Retentia for the vertical pitch: Chromium at 390x844, deviceScaleFactor 3, touch.
// Runs against BASE_URL (default http://localhost:3000), which must be serving a SCRATCH copy of data/retentia.db
// (see prepare-scratch-db.cjs). Nothing is saved or imported: the Excel file is only parsed in the browser.
//
// Retentia has no phone layout yet (a fixed 240 px desktop menu sits on the left), so for the recording only a small
// stylesheet hides that menu and trims page padding. Everything else on screen is the live page as rendered.
// Usage (from retentia/): node docs/videos/module-cxo-vertical-pitch/capture.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, "../../..");
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const PASSWORD = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());
const OUT = path.join(HERE, "captures");
fs.mkdirSync(OUT, { recursive: true });

const RECORDING_CSS = `
  aside.no-print { display: none !important; }
  header.no-print { padding-left: 16px !important; padding-right: 16px !important; }
  main { padding: 16px !important; }
  html, body { overflow-x: hidden !important; }
  *, *::before, *::after { caret-color: transparent !important; transition: none !important; animation: none !important; }
`;

const browser = await chromium.launch();
const boxes = {};
const issues = [];

async function session(email) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && issues.push(`${email}: ${m.text()}`));
  page.on("pageerror", (e) => issues.push(`${email}: ${e.message}`));
  await page.goto(`${BASE}/login`);
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await Promise.all([page.waitForURL(/\/w(\/|$)/), page.keyboard.press("Enter")]);
  return { ctx, page };
}

async function shoot(page, name, url, { prepare, marks = {} } = {}) {
  if (url) { await page.goto(BASE + url); await page.waitForLoadState("networkidle"); }
  await page.addStyleTag({ content: RECORDING_CSS });
  if (prepare) await prepare(page);
  await page.waitForTimeout(600);
  const height = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight));
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true, clip: { x: 0, y: 0, width: 390, height } });
  const m = {};
  for (const [k, loc] of Object.entries(marks)) {
    const b = await loc(page).first().boundingBox();
    if (b) m[k] = { x: b.x, y: b.y, w: b.width, h: b.height };
  }
  boxes[name] = { width: 390, height, marks: m };
  console.log(`captured ${name} (390x${height} css px @3x)`);
}

// Company Admin / Head of Customer Success: the leader's full view
{
  const { ctx, page } = await session("daniel.ortiz@acmecloud.demo");
  await shoot(page, "dashboard", "/w/dashboard", {
    marks: {
      kpis: (p) => p.getByText("Accounts", { exact: true }).locator("xpath=ancestor::div[contains(@class,'grid')][1]"),
      donut: (p) => p.getByText("Portfolio health distribution"),
      units: (p) => p.getByText("Health & risk by internal business unit"),
      pipeline: (p) => p.getByText("Renewal pipeline & risk horizon"),
      drivers: (p) => p.getByText("Top fired early-warning drivers"),
    },
  });
  await shoot(page, "accounts", "/w/accounts", { marks: { bluefin: (p) => p.getByRole("link", { name: "Bluefin Logistics" }) } });
  await shoot(page, "account-bluefin", "/w/accounts/49", {
    marks: { explained: (p) => p.getByText("Health score explained"), final: (p) => p.getByText("Final score"), metrics: (p) => p.getByRole("heading", { name: "Metrics" }) },
  });
  await shoot(page, "rules", "/w/admin/rules", {
    marks: { builder: (p) => p.getByText("Match", { exact: true }), list: (p) => p.getByText(/^Rules \(\d+\)$/) },
  });
  await shoot(page, "import", "/w/admin/import", {
    prepare: async (p) => {
      await p.locator("input[type=file]").first().setInputFiles(path.join(APP, "demo-accounts-upload.xlsx"));
      await p.waitForTimeout(1500);
      await p.addStyleTag({ content: RECORDING_CSS });
    },
    marks: {},
  });
  await shoot(page, "digest", "/w/digest", { marks: { kpis: (p) => p.getByText(/Red \/ Amber &/i), renewals: (p) => p.getByText("2 · Upcoming renewals") } });
  await ctx.close();
}
// CSM: the same dashboard, scoped to his own book
{
  const { ctx, page } = await session("marcus.webb@acmecloud.demo");
  await shoot(page, "dashboard-csm", "/w/dashboard", { marks: {} });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, "boxes.json"), JSON.stringify(boxes, null, 2));
fs.writeFileSync(path.join(OUT, "browser-issues.json"), JSON.stringify(issues, null, 2));
console.log(`done, ${issues.length} browser console issue(s)`);
