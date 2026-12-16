// Retentia product demo generator, v2: PilotOpsAI-branded (pure Node.js).
//   Intro: 2 animated PilotOpsAI infographic cards -> crossfade into the live login -> product walkthrough
//   -> crossfade into a PilotOpsAI closing card. Persistent PilotOpsAI logo badge (bottom-right) via ffmpeg overlay.
//   Output: ./retentia-product-demo-v2.mp4 (v1 script and output are untouched).
//   Logo: ./pilotopsai-logo.png (navy text, for light backgrounds) and optional ./pilotopsai-logo-white.png
//   (white text, for dark backgrounds). Override with LOGO_PATH / LOGO_WHITE_PATH.
//
// Original v1 header follows.
// Retentia automated product demo generator (pure Node.js).
//   1. seeds the demo tenant + demo-accounts-upload.xlsx        (scripts/seed-demo.mjs)
//   2. generates per-beat narration with msedge-tts (en-US-AvaNeural)
//   3. drives the live app with Playwright at 1920x1080 and records it
//   4. lays every narration clip at the exact moment its action started, then muxes with ffmpeg-static
// Output: ./retentia-product-demo.mp4 (target 5:00-6:00)
//
// Prereqs: app running at http://localhost:3000 (`npm run build && npm start` gives the smoothest capture),
//          `npx playwright install chromium` once (or set CHROME_PATH to a Chrome/Edge executable).
// Usage:   node scripts/make-demo-video.mjs
// Env:     BASE_URL, DEMO_EMAIL, DEMO_PASSWORD, CHROME_PATH, TARGET_SECONDS (default 330), HEADFUL=1,
//          DEMO_TTS=silent  (offline dry run: timed silent placeholder audio instead of the voice)
import { chromium } from "playwright";
import ffmpegPath from "ffmpeg-static";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { SCENES, ttsText } from "./demo-narration-v2.mjs";
import { PALETTE, overlayHtml, overlayController } from "./demo-slides.mjs";

const ROOT = process.cwd();
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const EMAIL = process.env.DEMO_EMAIL || "superadmin@platform.io";
const PASSWORD = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());
const TARGET = Number(process.env.TARGET_SECONDS || 340);
const SILENT = process.env.DEMO_TTS === "silent";
const VOICE = "en-US-AvaNeural";
const BUILD = path.join(ROOT, ".demo-build-v2");
const AUDIO = path.join(BUILD, "audio");
const OUT = path.join(ROOT, "retentia-product-demo-v2.mp4");
const W = 1920, H = 1080;

const log = (...a) => console.log(`[demo ${new Date().toISOString().slice(11, 19)}]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function ffmpeg(args, { quiet = true } = {}) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-y", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${args.join(" ")}\n${r.stderr.slice(-3000)}`);
  if (!quiet) process.stdout.write(r.stderr);
  return r.stderr;
}
function mediaDuration(file) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-i", file], { encoding: "utf8" });
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr);
  if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  // WebM from the recorder has no duration header: decode once and read the last timestamp
  const d = spawnSync(ffmpegPath, ["-hide_banner", "-i", file, "-map", "0:v:0", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const all = [...d.stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)];
  if (!all.length) throw new Error(`Cannot read duration of ${file}`);
  const t = all[all.length - 1];
  return Number(t[1]) * 3600 + Number(t[2]) * 60 + Number(t[3]);
}

// ---------------------------------------------------------------- 1. seed
function seed() {
  log("Seeding demo tenant…");
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "seed-demo.mjs")], { stdio: "inherit", cwd: ROOT });
}

// ---------------------------------------------------------------- 2. narration
async function synth(text, file) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const dir = fs.mkdtempSync(path.join(BUILD, "tts-"));
      const { audioFilePath } = await tts.toFile(dir, text, { rate: "-2%" });
      fs.renameSync(audioFilePath, file);
      fs.rmSync(dir, { recursive: true, force: true });
      if (fs.statSync(file).size < 2000) throw new Error("empty audio");
      return;
    } catch (e) {
      log(`TTS attempt ${attempt} failed: ${e.message}`);
      if (attempt === 4) throw new Error(`Could not reach Microsoft Edge TTS (speech.platform.bing.com). Check your internet connection or run with DEMO_TTS=silent for a dry run.\n${e.message}`);
      await sleep(1500 * attempt);
    } finally {
      try { tts.close(); } catch {}
    }
  }
}

async function buildNarration() {
  fs.mkdirSync(AUDIO, { recursive: true });
  const clips = {};
  for (const [si, scene] of SCENES.entries())
    for (const [key, text] of Object.entries(scene.beats)) {
      const id = `s${si + 1}-${key}`;
      const file = path.join(AUDIO, `${id}.mp3`);
      const cache = file + ".txt";
      const spoken = ttsText(text);
      const stamp = `${SILENT ? "silent" : VOICE}|${spoken}`;
      if (!(fs.existsSync(file) && fs.existsSync(cache) && fs.readFileSync(cache, "utf8") === stamp)) {
        if (SILENT) {
          const secs = (spoken.split(/\s+/).length / 151) * 60;
          ffmpeg(["-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", secs.toFixed(2), "-c:a", "libmp3lame", "-b:a", "48k", file]);
        } else {
          log(`Voicing ${id}…`);
          await synth(spoken, file);
        }
        fs.writeFileSync(cache, stamp);
      }
      clips[id] = { file, dur: mediaDuration(file) };
    }
  const total = Object.values(clips).reduce((s, c) => s + c.dur, 0);
  log(`Narration: ${Object.keys(clips).length} clips, ${total.toFixed(1)}s of speech${SILENT ? " (silent placeholders)" : ""}`);
  return { clips, total };
}

// ---------------------------------------------------------------- 2b. brand assets (logo, sampled navy, watermark badge)
function findLogo(envKey, names) {
  if (process.env[envKey]) return path.resolve(process.env[envKey]);
  for (const n of names) { const f = path.join(ROOT, n); if (fs.existsSync(f)) return f; }
  return null;
}
const dataUrl = (f) => `data:${f.endsWith(".svg") ? "image/svg+xml" : f.endsWith(".jpg") || f.endsWith(".jpeg") ? "image/jpeg" : "image/png"};base64,${fs.readFileSync(f).toString("base64")}`;

async function brandAssets(browser) {
  const main = findLogo("LOGO_PATH", ["pilotopsai-logo.png", "pilotopsai-logo.svg", "pilotopsai_logo.png", "logo_horizontal_light.png", "logo.png"]);
  if (!main) throw new Error("PilotOpsAI logo not found. Put pilotopsai-logo.png in the project root or set LOGO_PATH.");
  const white = findLogo("LOGO_WHITE_PATH", ["pilotopsai-logo-white.png", "pilotopsai-logo-white.svg", "logo_horizontal_dark.png"]);
  const page = await browser.newPage({ viewport: { width: 1200, height: 400 }, deviceScaleFactor: 1 });
  // Offscreen <canvas>: dominant navy (dark, saturated-blue, opaque) pixel + tight bounding-box crop.
  const sample = async (src) => page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight); const x = c.getContext("2d");
    x.drawImage(img, 0, 0);
    const { data, width, height } = x.getImageData(0, 0, c.width, c.height);
    const counts = new Map(); let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
      if (a > 16) { const px = p % width, py = (p / width) | 0; if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py; }
      if (a < 250) continue;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (lum > 70 || b < r) continue; // navy candidates only: dark and blue-leaning
      const k = (r << 16) | (g << 8) | b; counts.set(k, (counts.get(k) || 0) + 1);
    }
    let best = null, n = 0; for (const [k, v] of counts) if (v > n) { best = k; n = v; }
    const navy = best == null ? null : "#" + best.toString(16).padStart(6, "0").toUpperCase();
    let cropped = src;
    if (maxX >= 0) {
      const w = maxX - minX + 1, h = maxY - minY + 1; const cc = document.createElement("canvas"); cc.width = w; cc.height = h;
      cc.getContext("2d").drawImage(img, minX, minY, w, h, 0, 0, w, h); cropped = cc.toDataURL("image/png");
    }
    return { navy, cropped };
  }, src);
  const a = await sample(dataUrl(main));
  const b = white ? await sample(dataUrl(white)) : null;
  const navy = a.navy || b?.navy || PALETTE.navy;
  const palette = { ...PALETTE, navy };
  const logos = { onLight: a.cropped, onDark: b ? b.cropped : a.cropped };
  log(`Brand: navy ${navy}${a.navy ? " (sampled from logo)" : " (default)"}, logo ${path.basename(main)}${white ? ` + ${path.basename(white)}` : ""}`);
  // Watermark badge: white pill, sky accent border, ~38px tall, transparent corners.
  await page.setContent(`<html><body style="margin:0;background:transparent">
    <div id="b" style="display:inline-flex;align-items:center;height:38px;padding:0 14px;border-radius:999px;background:#FFFFFF;border:2px solid ${palette.sky};box-sizing:border-box;box-shadow:0 1px 2px rgba(15,23,42,.08)">
      <img src="${logos.onLight}" style="height:22px;display:block"></div></body></html>`);
  await page.waitForTimeout(150);
  const badge = path.join(BUILD, "pilotopsai-badge.png");
  await page.locator("#b").screenshot({ path: badge, omitBackground: true });
  await page.close();
  return { palette, logos, badge };
}

// ---------------------------------------------------------------- 3. capture helpers
const CURSOR_SCRIPT = `
(() => {
  const KEY = "__demoCursor";
  const install = () => {
    if (document.getElementById(KEY)) return;
    const c = document.createElement("div");
    c.id = KEY;
    c.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24"><path d="M4 2l15 9.5-6.6 1.3 4.1 7.4-2.9 1.6-4.1-7.5L4 19z" fill="#111827" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: "fixed", left: "0", top: "0", zIndex: 2147483647, pointerEvents: "none", transform: "translate(-3px,-2px)", transition: "none", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.35))" });
    const ring = document.createElement("div");
    Object.assign(ring.style, { position: "fixed", width: "34px", height: "34px", marginLeft: "-17px", marginTop: "-17px", borderRadius: "50%", border: "3px solid rgba(79,70,229,.85)", zIndex: 2147483646, pointerEvents: "none", opacity: "0", transition: "transform .35s ease-out, opacity .35s ease-out" });
    document.documentElement.appendChild(ring);
    document.documentElement.appendChild(c);
    const saved = JSON.parse(sessionStorage.getItem(KEY) || '{"x":960,"y":540}');
    const place = (x, y) => { c.style.left = x + "px"; c.style.top = y + "px"; };
    place(saved.x, saved.y);
    window.addEventListener("mousemove", (e) => { place(e.clientX, e.clientY); sessionStorage.setItem(KEY, JSON.stringify({ x: e.clientX, y: e.clientY })); }, true);
    window.addEventListener("mousedown", (e) => {
      ring.style.left = e.clientX + "px"; ring.style.top = e.clientY + "px";
      ring.style.transition = "none"; ring.style.transform = "scale(.4)"; ring.style.opacity = "1";
      requestAnimationFrame(() => { ring.style.transition = "transform .35s ease-out, opacity .45s ease-out"; ring.style.transform = "scale(1.4)"; ring.style.opacity = "0"; });
    }, true);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install); else install();
})();`;

function makeActor(page) {
  let mx = 960, my = 540;
  const a = {
    page,
    async settle(ms = 700) { await page.waitForLoadState("networkidle").catch(() => {}); await sleep(ms); },
    async goto(url) { await page.goto(BASE + url); await a.settle(900); },
    async moveTo(target, { dx = 0, dy = 0 } = {}) {
      const loc = typeof target === "string" ? page.locator(target).first() : target;
      await loc.scrollIntoViewIfNeeded().catch(() => {});
      const b = await loc.boundingBox();
      if (!b) throw new Error(`No bounding box for ${target}`);
      const x = b.x + Math.min(b.width / 2, 60) + dx, y = b.y + Math.min(b.height / 2, 11) + dy; // first text line of wrapped links
      await page.mouse.move(x, y, { steps: 25 });
      mx = x; my = y;
      await sleep(250);
    },
    async moveXY(x, y) { await page.mouse.move(x, y, { steps: 25 }); mx = x; my = y; await sleep(200); },
    async click(target, opts) { await a.moveTo(target, opts); await sleep(200); await page.mouse.down(); await sleep(70); await page.mouse.up(); await sleep(350); },
    async type(target, text) { await a.click(target); await page.keyboard.press("Control+A").catch(() => {}); await page.keyboard.type(text, { delay: 55 }); await sleep(300); },
    async select(target, option) {
      const loc = typeof target === "string" ? page.locator(target).first() : target;
      await a.moveTo(loc); await sleep(250);
      await loc.selectOption(option); await sleep(900); // pause so the chosen value is readable
    },
    async hover(target, ms = 900) { await a.moveTo(target); await sleep(ms); },
    async scrollTo(target, ms = 600) {
      const loc = typeof target === "string" ? page.locator(target).first() : target;
      const b = await loc.boundingBox();
      if (!b) return;
      const delta = b.y - 160;
      const steps = Math.max(1, Math.round(Math.abs(delta) / 90));
      for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, delta / steps); await sleep(28); }
      await sleep(ms);
    },
    async scrollBy(dy, ms = 500) {
      const steps = Math.max(1, Math.round(Math.abs(dy) / 90));
      for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await sleep(28); }
      await sleep(ms);
    },
    async scrollTop() { await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" })); await sleep(700); },
    pos: () => ({ mx, my }),
    _beat: 10,
    beatDur() { return a._beat; },
  };
  return a;
}

// ---------------------------------------------------------------- 4. the walkthrough
function walkthrough(a) {
  const p = a.page;
  return [
    // Scene 1 — PilotOpsAI intro cards, crossfade into the live login (overlay is already on screen from first paint)
    {
      card1: async () => { await p.evaluate((d) => window.__pilot.show("card1", d), a.beatDur()); },
      card2: async () => { await p.evaluate((d) => window.__pilot.show("card2", d), a.beatDur()); },
      login: async () => {
        await p.evaluate(() => window.__pilot.hide(1.2));
        await a.type("#email", EMAIL); await a.type("#password", PASSWORD);
        await a.click("button[type=submit]"); await p.waitForURL("**/platform"); await a.settle(600);
      },
    },
    // Scene 2 — Multi-tenant control
    {
      console: async () => {
        await a.hover("input[name=name]", 700); await a.hover("select[name=plan_tier]", 700); await a.hover("input[name=seat_limit]", 700);
        await a.scrollTo("table", 400); await a.hover("table tbody tr:has-text('Helix Robotics') td:nth-child(4)", 900); await a.hover("table tbody tr:has-text('Northstar Cloud') td:nth-child(4)", 900);
      },
      tenant: async () => {
        await a.click("a:has-text('Northstar Cloud')"); await p.waitForURL("**/platform/tenants/**"); await a.settle(800);
        await a.hover("select[name=plan_tier]", 800); await a.hover("input[name=seat_limit]", 800);
        await a.scrollTo("h2:has-text('Company Admins')", 600); await a.hover("table tbody tr:has-text('alex.rivera') button:has-text('Reset password')", 900);
        await a.scrollTop();
      },
      inspect: async () => { await a.click("button:has-text('Inspect workspace')"); await p.waitForURL(/\/w$/); await a.settle(900); await a.hover("button:has-text('Exit to Platform Console')", 1400); await a.moveXY(900, 500); },
    },
    // Scene 3 — Hierarchy & visibility
    {
      open: async () => { await a.click("a:has-text('Roles & Business Units')"); await p.waitForURL("**/admin/org"); await a.settle(600); await a.hover("input[value='VP of Customer Success']", 1000); await a.hover("input[value='Enterprise']", 900); },
      tree: async () => {
        await a.click("aside a:has-text('Users & Access')"); await p.waitForURL("**/admin/users"); await a.settle(500);
        await a.scrollTo("h2:has-text('Reporting hierarchy')", 600);
        for (const n of ["Maya Chen", "Daniel Brooks", "Priya Nair", "Jordan Lee", "Sofia Martinez"]) await a.hover(`a:has-text('${n}')`, 1100);
      },
      visibility: async () => {
        await a.click("a:has-text('Daniel Brooks')"); await p.waitForURL(/\/admin\/users\/\d+/); await a.settle(600);
        await a.hover("h1", 1200); await a.hover("select[name=reports_to]", 1200); await a.hover("select[name=role_id]", 900);
      },
      access: async () => { await a.scrollTo("h2:has-text('Additional access')", 800); await a.hover("select[name=bu_ids]", 1200); await a.hover("select[name=account_ids]", 1000); await a.scrollTo("h2:has-text('Offboarding')", 700); await a.hover("button:has-text('Transfer & offboard')", 1200); },
    },
    // Scene 4 — Metric registry
    {
      open: async () => { await a.click("aside a:has-text('Metric Registry')"); await p.waitForURL("**/admin/metrics"); await a.settle(600); await a.hover("select[name=format]", 900); await a.hover("select[name=editable_by]", 900); },
      rows: async () => {
        await a.scrollTo("h2:has-text('Metrics (')", 500);
        for (const n of ["ARR", "Product Adoption", "Client Attrition Risk", "Executive Sponsor Sentiment"]) await a.hover(`.card div.font-medium:text-is('${n}')`, 1500);
      },
      edit: async () => {
        const row = p.locator("div.border-b:has(div.font-medium:text-is('Executive Sponsor Sentiment'))").first();
        await a.click(row.locator("button:has-text('Edit')"));
        await a.hover(row.locator("select[name=direction]"), 1000); await a.hover(row.locator("select[name=editable_by]"), 1000); await a.hover(row.locator("textarea[name=options]"), 1200);
        await a.click(row.locator("button:has-text('Close')"));
      },
    },
    // Scene 5 — Manual account + Excel ingestion
    {
      manual: async () => {
        await a.click("aside a:has-text('Accounts')"); await p.waitForURL("**/w/accounts"); await a.settle(500);
        await a.click("button:has-text('+ New account')"); await sleep(500);
        const m = p.locator("div.fixed");
        await a.type(m.locator("input[name=name]"), "Atlas Manufacturing Co");
        await a.select(m.locator("select[name=owner_id]"), { label: "Jordan Lee" });
        await a.select(m.locator("select[name=bu_id]"), { label: "Enterprise" });
        const d = new Date(Date.now() + 110 * 864e5).toISOString().slice(0, 10);
        await m.locator("input[name=renewal_date]").fill(d); await a.hover(m.locator("input[name=renewal_date]"), 500);
        await a.type(m.locator("div:has(> label:text-is('ARR')) input"), "215000");
        await a.type(m.locator("div:has(> label:text-is('Product Adoption')) input"), "62");
        await a.type(m.locator("div:has(> label:text-is('Client Attrition Risk')) input"), "8");
        await a.select(m.locator("div:has(> label:text-is('Executive Sponsor Sentiment')) select"), "Supportive");
      },
      saved: async () => { await a.click("div.fixed button:has-text('Save')"); await p.waitForURL(/\/w\/accounts\/\d+/); await a.settle(700); await a.hover("h2:has-text('Health score explained')", 1500); },
      upload: async () => {
        await a.click("aside a:has-text('Import Excel / CSV')"); await p.waitForURL("**/admin/import"); await a.settle(600);
        await a.hover("a:has-text('Download .xlsx Template')", 1000);
        await a.moveTo("input[type=file]");
        await p.setInputFiles("input[type=file]", path.join(ROOT, "demo-accounts-upload.xlsx"));
        await p.waitForSelector("text=8 data row(s)"); await sleep(1200);
      },
      mapping: async () => {
        await a.scrollTo("h2:has-text('2 · Map columns')", 600);
        const rows = p.locator("table tbody tr");
        const n = await rows.count();
        for (let i = 0; i < n; i++) { await a.hover(rows.nth(i).locator("select").first(), 1050); if (i === 4) await a.scrollBy(260, 500); }
        await a.scrollTo("h3:has-text('Account Owner')", 600);
        await a.hover("h3:has-text('Account Owner') + div select", 1200);
      },
      import: async () => { await a.scrollTo("h2:has-text('3 · Import')", 500); await a.click("button:has-text('Import 8 row(s)')"); await p.waitForSelector("text=Import complete", { timeout: 30000 }); await a.hover("text=Import complete", 1800); },
      list: async () => { await a.click("aside a:has-text('Accounts')"); await p.waitForURL("**/w/accounts"); await a.settle(800); await a.hover("table tbody tr:nth-child(1) td:nth-child(2)", 1300); await a.hover("table thead th:has-text('Client Attrition Risk')", 1200); await a.hover("table tbody tr:nth-child(3) td:nth-child(2)", 1000); },
    },
    // Scene 6 — Rules & triage
    {
      rules: async () => { await a.click("aside a:has-text('Health Rules')"); await p.waitForURL("**/admin/rules"); await a.settle(600); await a.hover("h1", 800); await a.scrollTo("h2:has-text('Rules (')", 600); },
      rule: async () => {
        const row = p.locator("div.border-b:has-text('Churn risk: attrition spike')").first();
        await a.hover(row.locator("div.font-mono"), 1500);
        await a.click(row.locator("button:has-text('Edit')")); await sleep(600);
        await a.scrollTo(row.locator("input[placeholder^='e.g.']"), 700);
        const conds = row.locator("div.rounded-md.border.bg-white");
        for (let i = 0; i < 4; i++) await a.hover(conds.nth(i), 1300);
        await a.hover(row.locator("button:has-text('OR')").nth(1), 900);
        await a.hover(row.locator("input[type=number]").first(), 900);
        await a.click(row.locator("button:has-text('Close')"));
      },
      overview: async () => { await a.click("aside a:has-text('Overview')"); await p.waitForURL(/\/w$/); await a.settle(700); for (const t of ["Red", "Yellow", "Renewals"]) await a.hover(`.card:has(.label:has-text('${t}'))`, 1100); await a.hover("h2:has-text('Top risks')", 900); },
      account: async () => {
        await a.click("a:has-text('Vertex Freight Systems')"); await p.waitForURL(/\/w\/accounts\/\d+/); await a.settle(700);
        await a.hover("text=Starting base score", 1200);
        const lines = p.locator(".card").first().locator("div.border-b");
        const n = await lines.count();
        for (let i = 1; i < n; i++) await a.hover(lines.nth(i).locator("span").last(), 1000);
        await a.hover("text=Final score", 1200);
      },
      digest: async () => { await a.click("aside a:has-text('Digest & Action Report')"); await p.waitForURL("**/w/digest"); await a.settle(700); await a.hover("h2:has-text('1 · Red')", 1100); await a.scrollTo("h2:has-text('2 · Upcoming renewals')", 900); await a.scrollTop(); await a.hover("a:has-text('Export .xlsx')", 1000); },
    },
    // Closing — crossfade from the Digest into the PilotOpsAI closing card
    {
      closing: async () => { await p.evaluate((d) => window.__pilot.show("closing", d, { fadeIn: 1.3 }), a.beatDur()); },
    },
  ];
}

// ---------------------------------------------------------------- 5. record
async function record(clips, gap, brand, browser) {

  const vidDir = path.join(BUILD, "video");
  fs.rmSync(vidDir, { recursive: true, force: true });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, recordVideo: { dir: vidDir, size: { width: W, height: H } } });
  await context.addInitScript(CURSOR_SCRIPT);
  await context.addInitScript(overlayController(overlayHtml(brand.palette, brand.logos), true));
  const page = await context.newPage();
  const t0 = Date.now();
  // prelude: open the login page with the intro overlay already painted; everything before this is trimmed
  await page.goto(BASE + "/login");
  await page.waitForLoadState("networkidle").catch(() => {});
  await sleep(400);
  const trimStart = Math.max(0, (Date.now() - t0) / 1000 - 0.25);
  page.on("pageerror", (e) => log("page error:", e.message));
  const a = makeActor(page);
  const plan = walkthrough(a);
  const cues = [];
  for (const [si, scene] of SCENES.entries()) {
    log(`Scene ${si + 1}: ${scene.title}`);
    const sceneStart = (Date.now() - t0) / 1000;
    for (const key of Object.keys(scene.beats)) {
      const id = `s${si + 1}-${key}`;
      const act = plan[si][key];
      if (!act) throw new Error(`No action for beat ${id}`);
      const at = (Date.now() - t0) / 1000;
      cues.push({ id, at, file: clips[id].file, dur: clips[id].dur });
      a._beat = clips[id].dur + gap;
      try {
        await act();
      } catch (e) {
        await page.screenshot({ path: path.join(BUILD, `failed-${id}.png`) }).catch(() => {});
        throw new Error(`Beat ${id} failed (screenshot in .demo-build/failed-${id}.png): ${e.message}`);
      }
      const remaining = at + clips[id].dur + gap - (Date.now() - t0) / 1000;
      if (remaining > 0) await sleep(remaining * 1000);
    }
    log(`  scene ${si + 1} took ${((Date.now() - t0) / 1000 - sceneStart).toFixed(1)}s`);
  }
  await sleep(1500);
  const total = (Date.now() - t0) / 1000;
  const video = page.video();
  await context.close();
  const webm = await video.path();
  return { webm, cues, total, trimStart };
}

// ---------------------------------------------------------------- 6. mux (trim lead-in, watermark, voice)
function mux({ webm, cues, total, trimStart = 0 }, badge) {
  const vfull = mediaDuration(webm);
  const lead = Math.max(0, vfull - total); // recorder frames before t0
  const cut = lead + trimStart;             // drop blank frames before the intro card is painted
  const vdur = vfull - cut;
  log(`Recorded ${vfull.toFixed(1)}s; trimming ${cut.toFixed(2)}s of lead-in -> ${vdur.toFixed(1)}s`);
  const narration = path.join(BUILD, "narration.wav");
  const inputs = cues.flatMap((c) => ["-i", c.file]);
  const filters = cues.map((c, i) => `[${i}:a]aresample=48000,adelay=${Math.max(0, Math.round((c.at - trimStart) * 1000))}:all=1[a${i}]`);
  filters.push(`${cues.map((_, i) => `[a${i}]`).join("")}amix=inputs=${cues.length}:normalize=0:dropout_transition=0,apad,atrim=0:${vdur.toFixed(3)}[out]`);
  const script = path.join(BUILD, "audio-filter.txt");
  fs.writeFileSync(script, filters.join(";\n"));
  ffmpeg([...inputs, "-filter_complex_script", script, "-map", "[out]", "-ac", "2", "-ar", "48000", narration]);
  log("Encoding final MP4 with PilotOpsAI watermark (libx264, CRF 18)…");
  ffmpeg([
    "-ss", cut.toFixed(3), "-i", webm, "-i", narration, "-loop", "1", "-i", badge,
    "-filter_complex",
    `[0:v]scale=${W}:${H}:flags=lanczos,setsar=1,fps=30[base];[2:v]format=rgba,colorchannelmixer=aa=0.90[wm];[base][wm]overlay=x=W-w-28:y=H-h-24:shortest=1:format=auto,format=yuv420p[v]`,
    "-map", "[v]", "-map", "1:a:0",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-movflags", "+faststart",
    "-c:a", "aac", "-b:a", "192k", "-t", vdur.toFixed(3), OUT,
  ]);
  return { vdur, lead: -trimStart };
}

function verify(cues, lead) {
  const info = spawnSync(ffmpegPath, ["-hide_banner", "-i", OUT], { encoding: "utf8" }).stderr;
  const dur = mediaDuration(OUT);
  const vs = /Video: ([^\n]+)/.exec(info)?.[1] ?? "?";
  const as = /Audio: ([^\n]+)/.exec(info)?.[1] ?? "?";
  const mm = `${Math.floor(dur / 60)}:${String(Math.round(dur % 60)).padStart(2, "0")}`;
  log(`Output: ${OUT}`);
  log(`  duration ${dur.toFixed(1)}s (${mm})  ${dur >= 330 && dur <= 360 ? "✓ within 5:30–6:00" : dur >= 300 && dur <= 375 ? "~ close to the 5:30–6:00 target, adjust TARGET_SECONDS" : "✗ outside target, adjust TARGET_SECONDS"}`);
  log(`  video: ${vs}`);
  log(`  audio: ${as}`);
  const last = cues[cues.length - 1];
  log(`  sync: ${cues.length} narration cues placed at their action start (+${lead.toFixed(2)}s recorder lead-in); last cue ends at ${(last.at + lead + last.dur).toFixed(1)}s of ${dur.toFixed(1)}s`);
  fs.writeFileSync(path.join(BUILD, "cue-sheet.json"), JSON.stringify(cues.map((c) => ({ id: c.id, start: +(c.at + lead).toFixed(2), duration: +c.dur.toFixed(2) })), null, 2));
  return dur;
}

// ---------------------------------------------------------------- main
(async () => {
  fs.mkdirSync(BUILD, { recursive: true });
  const ping = await fetch(BASE + "/login").catch(() => null);
  if (!ping || !ping.ok) throw new Error(`Retentia is not reachable at ${BASE}. Start it first: npm run build && npm start`);
  seed();
  const { clips, total: speech } = await buildNarration();
  const beats = Object.keys(clips).length;
  // spread spare time as breathing room after each beat; actions that outrun speech eat into it
  const gap = Math.min(4, Math.max(0.6, (TARGET - speech - 6) / beats));
  log(`Beat gap ${gap.toFixed(2)}s (target ≈ ${TARGET}s)`);
  const recFile = path.join(BUILD, "recording.json");
  let rec, brand;
  if (process.env.MUX_ONLY === "1" && fs.existsSync(recFile)) {
    rec = JSON.parse(fs.readFileSync(recFile, "utf8")); // re-mux the last recording without re-driving the browser
  } else {
    const browser = await chromium.launch({ headless: process.env.HEADFUL !== "1", executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox", "--hide-scrollbars"] });
    try {
      brand = await brandAssets(browser);
      rec = await record(clips, gap, brand, browser);
    } finally { await browser.close(); }
    fs.writeFileSync(recFile, JSON.stringify(rec));
  }
  log(`Walkthrough finished in ${rec.total.toFixed(1)}s`);
  const badge = path.join(BUILD, "pilotopsai-badge.png");
  if (!fs.existsSync(badge)) throw new Error("Watermark badge missing; run without MUX_ONLY first.");
  const { lead } = mux(rec, badge);
  const dur = verify(rec.cues, lead);
  if (dur < 300 || dur > 375) process.exitCode = 2;
})().catch((e) => { console.error(e); process.exit(1); });
