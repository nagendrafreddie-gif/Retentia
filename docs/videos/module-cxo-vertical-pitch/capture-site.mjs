// Live mobile capture of https://pilotopsai.co/products/retentia for the closing card.
// Chromium at 390x844, deviceScaleFactor 2, touch. Read-only: it only loads and scrolls the public page.
// Writes captures/retentia-live-demos-mobile.png (the viewport scrolled to "See Retentia in Action"),
// captures/site-hero.png (the viewport at the top) and captures/site-full.png (whole page, for the scroll in the phone),
// and adds their sizes to captures/boxes.json.
// Usage (from retentia/): node docs/videos/module-cxo-vertical-pitch/capture-site.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "captures");
const URL = "https://pilotopsai.co/products/retentia";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle", timeout: 90000 });
await page.evaluate(() => document.fonts.ready);
await sleep(1500);
const hide = `*, *::before, *::after { caret-color: transparent !important; } ::-webkit-scrollbar { display: none; }`;
await page.addStyleTag({ content: hide });
await page.screenshot({ path: path.join(OUT, "site-hero.png") });

// where the demo section starts (its heading), minus room for the sticky header if there is one
const geo = await page.evaluate(() => {
  const h = [...document.querySelectorAll("h2")].find((e) => /See Retentia in Action/i.test(e.textContent));
  const sec = h.closest("section") || h.parentElement;
  const top = sec.getBoundingClientRect().top + scrollY;
  const header = document.querySelector("header, nav");
  const pos = header ? getComputedStyle(header).position : "none";
  const hh = header && (pos === "fixed" || pos === "sticky") ? header.getBoundingClientRect().height : 0;
  return { top: Math.round(top), headTop: Math.round(h.getBoundingClientRect().top + scrollY), headerPos: pos, headerH: Math.round(hh), height: document.documentElement.scrollHeight };
});
console.log(JSON.stringify(geo));
const target = Math.max(0, geo.headTop - geo.headerH - 56);
// scroll smoothly down, like a thumb would, then let the YouTube embeds paint
for (let y = 0; y <= target; y += 40) { await page.evaluate((y) => scrollTo(0, y), y); await sleep(25); }
await page.evaluate((y) => scrollTo(0, y), target);
await page.waitForLoadState("networkidle").catch(() => {});
for (const f of page.frames().filter((f) => /youtube/.test(f.url()))) await f.waitForLoadState("load").catch(() => {});
await sleep(4000);
await page.screenshot({ path: path.join(OUT, "retentia-live-demos-mobile.png") });
// whole page for the scroll inside the phone, taken while the YouTube embeds are painted. The fixed header is hidden
// for this one shot (a full-page shot would paint it mid-page); stage.html pins a copy of the real header on top
// while it scrolls, as the page itself does.
const hdr = await page.addStyleTag({ content: "header, nav { visibility: hidden !important; }" });
await sleep(300);
await page.screenshot({ path: path.join(OUT, "site-full.png"), fullPage: true });
await hdr.evaluate((n) => n.remove());
await browser.close();

const boxes = JSON.parse(fs.readFileSync(path.join(OUT, "boxes.json"), "utf8"));
boxes["site-full"] = { width: 390, height: geo.height, dpr: 2, marks: {}, demoScroll: target, headerH: geo.headerH };
boxes["retentia-live-demos-mobile"] = { width: 390, height: 844, dpr: 2, marks: {} };
boxes["site-hero"] = { width: 390, height: 844, dpr: 2, marks: {} };
fs.writeFileSync(path.join(OUT, "boxes.json"), JSON.stringify(boxes, null, 2));
console.log(`captured, demo section at scroll ${target}`);
