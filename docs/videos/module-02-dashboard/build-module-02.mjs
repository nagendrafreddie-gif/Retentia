// Retentia walkthrough video, Module 2: Portfolio Dashboard & Role-Based Visibility.
// Same pipeline, voice, cards and music mix as Module 1 (docs/videos/module-01-my-profile/build-module-01.mjs):
//
//   1. voices every narration beat (narration.mjs) with Microsoft Edge neural TTS (en-US-JennyNeural, -9% rate)
//   2. drives the running app with Playwright (1920x1080) and captures each scene losslessly-ish via the
//      Chrome DevTools screencast (JPEG q95 frames + real timestamps) -> scenes/scene-N.mp4 (with its own voice)
//   3. renders the 4 s section cards and the outro on Retentia's slate/indigo palette -> cards/*.mp4
//   4. joins everything with 0.6 s cross-dissolves, lays the voice on its cue times, loops the background
//      music and rides its volume (ducked under the voice, swelled on cards and the outro)
//   5. writes module-02-dashboard.mp4 (1920x1080, 30 fps, H.264 High + AAC 48 kHz) and qa/ checks,
//      plus the two real PDF exports (Company Admin and CSM) in qa/
//
// The app must already be running against a SCRATCH copy of the database (never the live data/retentia.db):
//   node docs/videos/module-02-dashboard/prepare-scratch-db.cjs <scratch>/data/retentia.db
//   $env:RETENTIA_DB_PATH="<scratch>/data/retentia.db"; node node_modules/next/dist/bin/next start -p 3200
//   $env:BASE_URL="http://localhost:3200"; node docs/videos/module-02-dashboard/build-module-02.mjs
//
// Env: BASE_URL (required, must not be :3000), ADMIN_EMAIL, CSM_EMAIL, DEMO_PASSWORD, VOICE, RATE,
//      ONLY=assemble  (re-mix and re-encode from the existing scenes/ and cards/ without re-recording)
//      SCENES=3,4     (re-record only these scenes; the rest are replayed off camera so the app state matches)
import { chromium } from "playwright";
import ffmpegPath from "ffmpeg-static";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MODULE, SCENES, ttsText } from "./narration.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, "../../..");
const BASE = (process.env.BASE_URL || "").replace(/\/$/, "");
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "daniel.ortiz@acmecloud.demo";
const CSM_EMAIL = process.env.CSM_EMAIL || "marcus.webb@acmecloud.demo";
const PASSWORD = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());
const VOICE = process.env.VOICE || "en-US-JennyNeural";
const RATE = process.env.RATE || "-9%";
const W = 1920, H = 1080, FPS = 30;
const CARD_SECONDS = 4.0;   // section cards and the outro
const XFADE = 0.6;          // cross-dissolve between every scene and card
const OUTRO_XFADE = 1.0;    // outro card -> blank slate
const BLANK_SECONDS = 2.0;  // clean slate at the end for the next module
const FADE_IN = 2.0;        // fade into scene 1
const GAP = 0.9;            // breathing pause after each spoken beat
const PREROLL = 1.3, PREROLL_FIRST = 2.2, TAIL = 1.6;
const SLATE = "#0F172A", INDIGO = "#4F46E5";
const MUSIC_DUCK = 0.085, MUSIC_SWELL = 0.70, MUSIC_LUFS = -17, VOICE_LUFS = -16;

const DIR = {
  audio: path.join(HERE, "audio"), scenes: path.join(HERE, "scenes"), cards: path.join(HERE, "cards"),
  qa: path.join(HERE, "qa"), work: path.join(HERE, ".work"),
};
const OUT = path.join(HERE, "module-02-dashboard.mp4");
for (const d of Object.values(DIR)) fs.mkdirSync(d, { recursive: true });

const log = (...a) => console.log(`[m02 ${new Date().toISOString().slice(11, 19)}]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
const now = () => Date.now() / 1000;

function ffmpeg(args) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-y", ...args], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${args.join(" ").slice(0, 600)}\n${r.stderr.slice(-3000)}`);
  return r.stderr;
}
function duration(file) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-i", file, "-f", "null", "-"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const all = [...r.stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)];
  if (!all.length) throw new Error(`Cannot read duration of ${file}`);
  const t = all[all.length - 1];
  return Number(t[1]) * 3600 + Number(t[2]) * 60 + Number(t[3]);
}
const X264 = ["-c:v", "libx264", "-preset", "slow", "-crf", "16", "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", String(FPS)];

// ------------------------------------------------------------------ 1. voice
async function synth(text, file) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const tts = new MsEdgeTTS();
    const tmp = fs.mkdtempSync(path.join(DIR.work, "tts-"));
    try {
      await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const { audioFilePath } = await tts.toFile(tmp, text, { rate: RATE });
      if (fs.statSync(audioFilePath).size < 4000) throw new Error("empty audio");
      fs.copyFileSync(audioFilePath, file);
      return;
    } catch (e) {
      log(`  TTS attempt ${attempt} failed: ${e.message}`);
      if (attempt === 5) throw e;
      await sleep(2000 * attempt);
    } finally {
      try { tts.close(); } catch {}
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}
async function voice() {
  const clips = {};
  for (const scene of SCENES)
    for (const [key, text] of Object.entries(scene.beats)) {
      const id = `${scene.id}-${key}`;
      const raw = path.join(DIR.audio, `${id}.mp3`);
      const stamp = `${VOICE}|${RATE}|${ttsText(text)}`;
      const stampFile = raw + ".txt";
      if (!(fs.existsSync(raw) && fs.existsSync(stampFile) && fs.readFileSync(stampFile, "utf8") === stamp)) {
        log(`Voicing ${id}…`);
        await synth(ttsText(text), raw);
        fs.writeFileSync(stampFile, stamp);
      }
      clips[id] = { file: raw, dur: duration(raw), text };
    }
  const total = Object.values(clips).reduce((s, c) => s + c.dur, 0);
  log(`Voice: ${Object.keys(clips).length} clips, ${total.toFixed(1)} s of speech (${VOICE}, ${RATE})`);
  return clips;
}

// ------------------------------------------------------------------ 2. capture: page helpers (visual only, injected into the page)
const PAGE_HELPERS = `
(() => {
  if (window.__m02) return;
  // Export to PDF calls window.print(); during the recording the print window is drawn in the page instead
  // (an OS print dialog never reaches a screen recording), so just note that it was asked for.
  window.print = () => { window.__printAsked = (window.__printAsked || 0) + 1; };
  const css = \`
    #__cur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
    #__ring{position:fixed;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;border:3px solid rgba(79,70,229,.9);z-index:2147483646;pointer-events:none;opacity:0}
    .__hl{position:absolute;z-index:2147483640;pointer-events:none;border:2.5px solid #4F46E5;border-radius:12px;
      box-shadow:0 0 0 6px rgba(79,70,229,.14),0 10px 30px rgba(79,70,229,.18);opacity:0;transition:opacity .45s ease, transform .45s ease;transform:scale(1.015)}
    .__hl.on{opacity:1;transform:scale(1)}
    /* drawn stand-in for the browser's hover tooltip (native tooltips never reach a screen recording) */
    #__tip{position:fixed;z-index:2147483645;pointer-events:none;background:#0F172A;color:#F8FAFC;border-radius:7px;padding:7px 11px;
      font:500 14px/1.25 ui-sans-serif,system-ui,"Segoe UI",sans-serif;box-shadow:0 8px 24px rgba(15,23,42,.28);white-space:nowrap;max-width:720px;overflow:hidden;text-overflow:ellipsis;
      opacity:0;transform:translateY(4px);transition:opacity .22s ease,transform .22s ease}
    #__tip.on{opacity:1;transform:none}
    /* drawn stand-in for the browser's print window: the page itself is shown with print styles (emulated), on grey */
    #__veil{position:fixed;inset:0;z-index:2147483630;background:#3C4043;opacity:0;transition:opacity .3s ease;pointer-events:none}
    #__veil.on{opacity:1}
    @media print {
      html.__pv, html.__pv body { background:#3C4043 !important; }
      html.__pv main { width:1123px; zoom:.8; margin:52px 0 52px 312px; padding:45px !important; background:#fff; box-shadow:0 6px 28px rgba(0,0,0,.5); }
    }
    #__pv{position:fixed;top:0;right:0;bottom:0;width:440px;z-index:2147483620;background:#fff;color:#202124;border-left:1px solid #DADCE0;
      font:14px/1.3 ui-sans-serif,system-ui,"Segoe UI",sans-serif;display:flex;flex-direction:column;opacity:0;transition:opacity .35s ease}
    #__pv.on{opacity:1}
    #__pv .hd{padding:26px 28px 18px;display:flex;justify-content:space-between;align-items:baseline}
    #__pv .hd b{font-size:22px;font-weight:500}
    #__pv .hd span{color:#5F6368;font-size:13px}
    #__pv .row{display:grid;grid-template-columns:120px 1fr;align-items:center;gap:12px;padding:11px 28px}
    #__pv .row .k{color:#3C4043}
    #__pv .row .v{border:1px solid #DADCE0;border-radius:6px;padding:8px 12px;color:#202124;display:flex;justify-content:space-between}
    #__pv .row .v:after{content:"\\\\25BE";color:#5F6368}
    #__pv .row .v.plain:after{content:""}
    #__pv .fn{margin:6px 28px 0;padding:10px 12px;background:#F1F3F4;border-radius:6px;color:#3C4043;font-size:13px;word-break:break-all}
    #__pv .ft{margin-top:auto;padding:20px 28px;border-top:1px solid #DADCE0;display:flex;justify-content:flex-end;gap:10px}
    #__pv button{font:500 14px ui-sans-serif,system-ui,"Segoe UI",sans-serif;border-radius:6px;padding:9px 22px;border:1px solid #DADCE0;background:#fff;color:#1A73E8}
    #__pv button.save{background:#1A73E8;border-color:#1A73E8;color:#fff}
  \`;
  const install = () => {
    if (document.getElementById("__cur")) return;
    const st = document.createElement("style"); st.textContent = css; document.documentElement.appendChild(st);
    const c = document.createElement("div"); c.id = "__cur";
    c.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M4 2l15 9.5-6.6 1.3 4.1 7.4-2.9 1.6-4.1-7.5L4 19z" fill="#111827" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    const ring = document.createElement("div"); ring.id = "__ring";
    document.documentElement.append(ring, c);
    const saved = JSON.parse(sessionStorage.getItem("__cur") || '{"x":1180,"y":640}');
    const place = (x, y) => { c.style.left = x + "px"; c.style.top = y + "px"; };
    place(saved.x, saved.y);
    addEventListener("mousemove", (e) => { place(e.clientX, e.clientY); sessionStorage.setItem("__cur", JSON.stringify({ x: e.clientX, y: e.clientY })); }, true);
    addEventListener("mousedown", (e) => {
      ring.style.left = e.clientX + "px"; ring.style.top = e.clientY + "px";
      ring.style.transition = "none"; ring.style.transform = "scale(.4)"; ring.style.opacity = "1";
      requestAnimationFrame(() => requestAnimationFrame(() => { ring.style.transition = "transform .45s ease-out, opacity .5s ease-out"; ring.style.transform = "scale(1.5)"; ring.style.opacity = "0"; }));
    }, true);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install); else install();

  const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  window.__m02 = {
    highlight(el, pad = 10) {
      const r = el.getBoundingClientRect();
      const d = document.createElement("div"); d.className = "__hl";
      // keep the frame fully on screen (header items sit a few px from the top and right edges)
      const top = Math.max(r.top - pad, 4), left = Math.max(r.left - pad, 4);
      const bottom = r.bottom + pad, right = Math.min(r.right + pad, innerWidth - 4);
      Object.assign(d.style, { left: left + scrollX + "px", top: top + scrollY + "px", width: right - left + "px", height: bottom - top + "px" });
      if (getComputedStyle(el).borderRadius === "9999px" || el.matches("a[href='/w/profile'] *, img.rounded-full")) d.style.borderRadius = "999px";
      document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
    },
    clear() { document.querySelectorAll(".__hl").forEach((d) => { d.classList.remove("on"); setTimeout(() => d.remove(), 500); }); },
    scrollTo(y, ms) {
      return new Promise((res) => {
        const y0 = scrollY, max = document.documentElement.scrollHeight - innerHeight; y = Math.max(0, Math.min(max, y));
        const t0 = performance.now();
        const step = (t) => { const k = Math.min(1, (t - t0) / ms); scrollTo(0, y0 + (y - y0) * ease(k)); k < 1 ? requestAnimationFrame(step) : res(); };
        requestAnimationFrame(step);
      });
    },
    /** the hover tooltip the browser would show for this chart element (its title), drawn next to the cursor */
    tip(text, x, y) {
      let t = document.getElementById("__tip");
      if (!t) { t = document.createElement("div"); t.id = "__tip"; document.documentElement.appendChild(t); }
      t.textContent = text; t.classList.remove("on");
      const w = Math.min(720, text.length * 8 + 30);
      Object.assign(t.style, { left: Math.min(x + 16, innerWidth - w - 12) + "px", top: Math.min(y + 24, innerHeight - 50) + "px" });
      requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("on")));
    },
    untip() { document.getElementById("__tip")?.classList.remove("on"); },
    /** screen point in the middle of one donut segment (status name as in its tooltip: Green, Amber, Red) */
    donutPoint(name) {
      const svg = document.querySelector('main svg[aria-label^="Health distribution"]');
      const c = [...svg.querySelectorAll("circle")].find((e) => e.querySelector("title")?.textContent.startsWith(name + ":"));
      const r = 70, len = parseFloat(c.getAttribute("stroke-dasharray")), off = -parseFloat(c.getAttribute("stroke-dashoffset"));
      const th = (off + len / 2) / r - Math.PI / 2, b = svg.getBoundingClientRect(), k = b.width / 180;
      return { x: b.left + (90 + r * Math.cos(th)) * k, y: b.top + (90 + r * Math.sin(th)) * k, text: c.querySelector("title").textContent };
    },
    veil(on) { let v = document.getElementById("__veil"); if (!v) { v = document.createElement("div"); v.id = "__veil"; document.documentElement.appendChild(v); } v.classList.toggle("on", on); },
    previewOn() {
      document.documentElement.classList.add("__pv");
      const p = document.createElement("div"); p.id = "__pv";
      const file = document.title.endsWith(".pdf") ? document.title : document.title + ".pdf";
      p.innerHTML = '<div class="hd"><b>Print</b><span>A4 · landscape</span></div>' +
        '<div class="row"><span class="k">Destination</span><span class="v">Save as PDF</span></div>' +
        '<div class="row"><span class="k">Pages</span><span class="v">All</span></div>' +
        '<div class="row"><span class="k">Layout</span><span class="v">Landscape</span></div>' +
        '<div class="row"><span class="k">Colour</span><span class="v">Colour</span></div>' +
        '<div class="row" style="padding-bottom:0"><span class="k">File name</span><span></span></div><div class="fn"></div>' +
        '<div class="ft"><button class="cancel">Cancel</button><button class="save">Save</button></div>';
      p.querySelector(".fn").textContent = file;
      document.documentElement.appendChild(p); requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add("on")));
    },
    previewOff() { document.documentElement.classList.remove("__pv"); document.getElementById("__pv")?.remove(); },
  };
})();`;

// Chrome DevTools screencast -> timestamped JPEG frames -> constant 30 fps H.264
class Recorder {
  constructor(page, dir) { this.page = page; this.dir = dir; }
  async start() {
    fs.rmSync(this.dir, { recursive: true, force: true }); fs.mkdirSync(this.dir, { recursive: true });
    this.frames = []; this.cdp = await this.page.context().newCDPSession(this.page);
    this.cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
      const arrive = now();
      const ts = metadata.timestamp && Math.abs(metadata.timestamp - arrive) < 3 ? metadata.timestamp : arrive;
      const file = path.join(this.dir, `f${String(this.frames.length).padStart(6, "0")}.jpg`);
      fs.writeFileSync(file, Buffer.from(data, "base64"));
      this.frames.push({ file, ts });
      this.cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    });
    await this.cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
    // force a first frame even on a static page
    await this.page.evaluate(() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01"; document.body.appendChild(d); setTimeout(() => d.remove(), 120); });
    const t = Date.now(); while (!this.frames.length && Date.now() - t < 5000) await sleep(20);
    this.t0 = now();
    return this.t0;
  }
  async stop() {
    this.t1 = now();
    await this.cdp.send("Page.stopScreencast").catch(() => {});
    await sleep(150); await this.cdp.detach().catch(() => {});
    return this.t1;
  }
  /** Writes an H.264 clip covering exactly [t0, t1]. */
  encode(out, { fadeIn = 0 } = {}) {
    const fr = this.frames.filter((f) => f.ts < this.t1);
    const startIdx = Math.max(0, fr.findLastIndex((f) => f.ts <= this.t0));
    const list = fr.slice(startIdx);
    const lines = [];
    for (let i = 0; i < list.length; i++) {
      const from = Math.max(this.t0, list[i].ts), to = i + 1 < list.length ? list[i + 1].ts : this.t1;
      if (to - from <= 0.0005) continue;
      lines.push(`file '${list[i].file.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`, `duration ${(to - from).toFixed(5)}`);
    }
    lines.push(lines[lines.length - 2]); // concat demuxer: repeat the last file so its duration is honoured
    const listFile = path.join(this.dir, "frames.txt");
    fs.writeFileSync(listFile, lines.join("\n"));
    const len = this.t1 - this.t0;
    const vf = [`fps=${FPS}`, `scale=${W}:${H}:flags=lanczos`, "setsar=1", "format=yuv420p"];
    if (fadeIn) vf.push(`fade=t=in:st=0:d=${fadeIn}:color=${SLATE}`);
    ffmpeg(["-f", "concat", "-safe", "0", "-i", listFile, "-vf", vf.join(","), "-t", len.toFixed(3), ...X264, "-an", out]);
    return { frames: list.length, len };
  }
}

function makeActor(page) {
  let mx = 1180, my = 640, beatStart = 0, beatDur = 1, beatWords = [];
  const a = {
    page,
    setBeat(start, dur, text) { beatStart = start; beatDur = dur; beatWords = text.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean); },
    /** wait until the voice reaches this phrase of the current beat (estimated from word position) */
    async atPhrase(phrase, lead = 0.15) {
      const p = phrase.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);
      let idx = -1;
      for (let i = 0; i + p.length <= beatWords.length; i++) if (p.every((w, j) => beatWords[i + j] === w)) { idx = i; break; }
      if (idx < 0) throw new Error(`phrase not in beat: ${phrase}`);
      await sleep((beatStart + (idx / beatWords.length) * beatDur - lead - now()) * 1000);
    },
    async moveXY(x, y, ms) {
      const dist = Math.hypot(x - mx, y - my);
      const dur = ms ?? Math.min(1100, Math.max(420, dist * 0.9));
      const n = Math.max(12, Math.round(dur / 16));
      const x0 = mx, y0 = my;
      for (let i = 1; i <= n; i++) {
        const k = i / n, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        await page.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e);
        await sleep(dur / n - 4);
      }
      mx = x; my = y;
    },
    loc: (t) => (typeof t === "string" ? page.locator(t).first() : t),
    async box(t) { const b = await a.loc(t).boundingBox(); if (!b) throw new Error(`not visible: ${t}`); return b; },
    async moveTo(t, { fx = 0.5, fy = 0.5, dx = 0, dy = 0, ms } = {}) {
      const b = await a.box(t);
      await a.moveXY(b.x + b.width * fx + dx, b.y + b.height * fy + dy, ms);
    },
    async click(t, opts) { await a.moveTo(t, opts); await sleep(260); await page.mouse.down(); await sleep(90); await page.mouse.up(); await sleep(400); },
    async type(t, text, delay = 85, opts) { await a.click(t, opts); await page.keyboard.type(text, { delay }); await sleep(350); },
    async highlight(t, pad = 10) { await a.loc(t).evaluate((el, pad) => window.__m02.highlight(el, pad), pad); },
    async clear() { await page.evaluate(() => window.__m02.clear()); await sleep(250); },
    async focus(t, { pad = 10, hold = 900, move = true, fx, fy } = {}) {
      await a.clear(); if (move) await a.moveTo(t, { fx, fy }); await a.highlight(t, pad); await sleep(hold);
    },
    /** smooth scroll so the element's top sits `top` px below the viewport top */
    async scrollToEl(t, top = 110, ms = 1100) {
      const y = await a.loc(t).evaluate((el, top) => el.getBoundingClientRect().top + scrollY - top, top);
      await page.evaluate(([y, ms]) => window.__m02.scrollTo(y, ms), [y, ms]); await sleep(250);
    },
    async scrollTop(ms = 1000) { await page.evaluate((ms) => window.__m02.scrollTo(0, ms), ms); await sleep(250); },
    /** hover a chart element and show the tooltip the browser would show for it (its title attribute) */
    async hoverTip(t, { fx = 0.5, fy = 0.5, hold = 300 } = {}) {
      await page.evaluate(() => window.__m02.untip());
      await a.moveTo(t, { fx, fy });
      const text = await a.loc(t).getAttribute("title");
      await page.evaluate(([s, x, y]) => window.__m02.tip(s, x, y), [text, a.pos().mx, a.pos().my]); await sleep(hold);
    },
    /** hover the middle of one donut segment: "Green", "Amber" or "Red" */
    async hoverDonut(name, hold = 300) {
      await page.evaluate(() => window.__m02.untip());
      const p = await page.evaluate((n) => window.__m02.donutPoint(n), name);
      await a.moveXY(p.x, p.y);
      await page.evaluate(([s, x, y]) => window.__m02.tip(s, x, y), [p.text, p.x, p.y]); await sleep(hold);
    },
    async untip() { await page.evaluate(() => window.__m02.untip()); await sleep(200); },
    /** select Export to PDF, then show the print window: the page with its print styles, on grey, with the print panel */
    async exportPdf() {
      const btn = 'main button:has-text("Export to PDF")';
      const before = await page.evaluate(() => window.__printAsked || 0);
      a.prevTitle = await page.title();
      await a.click(btn);
      await page.waitForFunction((n) => (window.__printAsked || 0) > n, before, { timeout: 5000 });
      await a.clear();
      await page.evaluate(() => window.__m02.veil(true)); await sleep(380);
      await page.evaluate(() => scrollTo(0, 0));
      await page.emulateMedia({ media: "print" });
      await page.evaluate(() => window.__m02.previewOn()); await sleep(250);
      await page.evaluate(() => window.__m02.veil(false)); await sleep(450);
    },
    async closePreview(button = "cancel") {
      await a.click(`#__pv button.${button}`); await sleep(200);
      await page.evaluate(() => window.__m02.veil(true)); await sleep(380);
      await page.emulateMedia({ media: "screen" });
      await page.evaluate((t) => { window.__m02.previewOff(); scrollTo(0, 0); document.title = t; }, a.prevTitle);
      await sleep(250); await page.evaluate(() => window.__m02.veil(false)); await sleep(450);
    },
    pos: () => ({ mx, my }),
  };
  return a;
}

// ------------------------------------------------------------------ 3. the storyboard
function storyboard(a) {
  const p = a.page;
  const panel = (h) => `main section.card:has(h2:text-is("${h}"))`;
  const kpis = "main div.grid:has(> div.card.py-4)";
  const kpi = (n) => `${kpis} > div.card >> nth=${n}`;
  const bar = (title) => `main div[title^="${title}"]`;
  const DIST = panel("Portfolio health distribution"), UNITS = panel("Health & risk by internal business unit");
  const RENEW = panel("Renewal pipeline & risk horizon"), DRIVERS = panel("Top fired early-warning drivers");
  const REGION = panel("Regional / country breakdown");
  const exportBtn = 'main button:has-text("Export to PDF")';
  const signIn = async (email) => {
    await a.type("#email", email, 75, { fx: 0.3 });
    await a.type("#password", PASSWORD, 120, { fx: 0.3 });
    await sleep(400);
    await a.click("button[type=submit]");
    await p.waitForURL(/\/w$/, { timeout: 20000 }); await p.waitForLoadState("networkidle"); await sleep(500);
  };
  const openDashboard = async () => {
    await a.click('aside a[href="/w/dashboard"]', { fx: 0.3 });
    await p.waitForURL("**/w/dashboard"); await p.waitForLoadState("networkidle"); await sleep(400);
  };
  return {
    "scene-1": {
      async setup() { await p.goto(BASE + "/login"); await p.waitForLoadState("networkidle"); await a.moveXY(1180, 640, 10); },
      intro: async () => {
        await sleep(900); await a.focus("div.rounded-xl.bg-white", { pad: 14, move: false, hold: 300 });
        await a.atPhrase("As before"); await a.moveTo("h1"); await sleep(400);
        await a.moveTo("p.muted"); await sleep(1200); await a.clear();
      },
      login: async () => {
        await a.atPhrase("Daniel types", 0.6);
        await signIn(ADMIN_EMAIL);
      },
      open: async () => {
        await a.focus("aside nav", { pad: 8, fx: 0.4, fy: 0.3, hold: 400 });
        await a.atPhrase("right between Overview and Accounts"); await a.focus('aside a[href="/w/dashboard"]', { pad: 5, fx: 0.3 });
        await a.atPhrase("Daniel selects it", 0.3); await a.clear();
        await openDashboard();
      },
      layout: async () => {
        await sleep(500); await a.focus("main h1", { pad: 8, fx: 0.4, hold: 300 });
        await a.atPhrase("Along the top"); await a.focus(kpis, { pad: 8, fx: 0.1, fy: 0.5, hold: 300 });
        await a.atPhrase("how many accounts are in view"); await a.moveTo(kpi(0), { fx: 0.3 });
        await a.atPhrase("their average health score"); await a.moveTo(kpi(1), { fx: 0.3 });
        await a.atPhrase("how many renewals are at risk"); await a.moveTo(kpi(2), { fx: 0.3 });
        await a.atPhrase("already overdue"); await a.moveTo(kpi(3), { fx: 0.3 });
        await a.atPhrase("Underneath sit the charts"); await a.clear();
        await a.moveXY(980, 760, 1100); await sleep(400); await a.moveXY(1240, 940, 1400);
        await a.atPhrase("so nobody has to"); await a.moveXY(1560, 560, 1200);
      },
    },
    "scene-2": {
      async setup() { await p.evaluate(() => scrollTo(0, 0)); await a.moveXY(1560, 560, 10); },
      distribution: async () => {
        await sleep(300); await a.atPhrase("First, Portfolio Health"); await a.focus(DIST, { pad: 8, fx: 0.25, fy: 0.15 });
        await a.atPhrase("Green means"); await a.hoverDonut("Green");
        await a.atPhrase("Amber means"); await a.hoverDonut("Amber");
        await a.atPhrase("And Red means"); await a.hoverDonut("Red");
        await a.atPhrase("Across Acme"); await a.untip(); await a.moveTo(`${DIST} ul`, { fx: 0.3, fy: 0.15 });
        await a.atPhrase("one is Amber"); await a.moveTo(`${DIST} ul`, { fx: 0.3, fy: 0.4 });
        await a.atPhrase("three are Red"); await a.moveTo(`${DIST} ul`, { fx: 0.3, fy: 0.63 });
      },
      units: async () => {
        await a.focus(UNITS, { pad: 8, fx: 0.3, fy: 0.15, hold: 300 });
        await a.atPhrase("Enterprise, Mid-Market"); await a.moveTo(`${UNITS} a:has-text("Enterprise")`, { fx: 0.5 });
        await a.atPhrase("Mid-Market, and Small"); await a.moveTo(`${UNITS} a:has-text("Mid-Market")`, { fx: 0.5 });
        await a.atPhrase("and Small and Medium"); await a.moveTo(`${UNITS} a:has-text("Small-Medium")`, { fx: 0.5 });
        await a.atPhrase("Each bar shows"); await a.hoverTip(bar("Enterprise · Green"));
        await a.atPhrase("Amber and Red, side by side"); await a.hoverTip(bar("Small-Medium · Amber"));
        await a.atPhrase("Mid-Market carries the most Red"); await a.hoverTip(bar("Mid-Market · Red"), { fx: 0.55 });
        await a.atPhrase("is the team to support first"); await sleep(500);
      },
      renewals: async () => {
        await a.untip(); await a.clear(); await a.scrollToEl(RENEW, 330, 1200);
        await a.focus(RENEW, { pad: 8, fx: 0.3, fy: 0.12, hold: 300 });
        await a.atPhrase("within thirty days"); await a.hoverTip(bar("≤ 30d · Red"));
        await a.atPhrase("thirty-one to sixty days"); await a.hoverTip(bar("31–60d · Red"));
        await a.atPhrase("sixty-one to ninety days"); await a.hoverTip(bar("61–90d · Red"));
        await a.atPhrase("more than ninety days away"); await a.hoverTip(bar("> 90d · Green"), { fy: 0.4 });
        await a.atPhrase("Here, a Red account"); await a.hoverTip(bar("≤ 30d · Red"));
        await a.atPhrase("another Red account follows"); await a.untip(); await a.moveTo(bar("31–60d · Red")); await sleep(700); await a.moveTo(bar("61–90d · Red"));
        await a.atPhrase("Those are the renewals"); await a.moveTo(bar("≤ 30d · Red"));
      },
      drivers: async () => {
        await a.clear(); await a.scrollToEl(DRIVERS, 110, 1200);
        await a.focus(DRIVERS, { pad: 8, fx: 0.3, fy: 0.15, hold: 300 });
        await a.atPhrase("such as a renewal at risk"); await a.hoverTip(bar("Renewal at risk"), { fx: 0.6 });
        await a.atPhrase("low product adoption"); await a.hoverTip(bar("Low adoption:"), { fx: 0.6 });
        await a.atPhrase("or negative sentiment"); await a.hoverTip(bar("Negative sentiment:"), { fx: 0.6 });
        await a.atPhrase("It tells you"); await a.untip();
      },
      regions: async () => {
        await a.focus(REGION, { pad: 8, fx: 0.3, fy: 0.15, hold: 300 });
        await a.atPhrase("everything sits under Unspecified"); await a.hoverTip(bar("Unspecified · Green"));
        await a.atPhrase("Once countries are added"); await a.untip(); await sleep(1500); await a.clear();
      },
    },
    "scene-3": {
      async setup() { await p.evaluate(() => scrollTo(0, 99999)); await a.moveXY(1300, 620, 10); },
      intro: async () => {
        await a.atPhrase("Back at the top"); await a.scrollTop(1300);
        await a.atPhrase("is the Export to PDF button"); await a.focus(exportBtn, { pad: 8, hold: 600 });
      },
      click: async () => {
        await a.atPhrase("Daniel selects it", 0.4);
        await a.exportPdf();
      },
      preview: async () => {
        await sleep(300);
        await a.atPhrase("The menu and buttons are hidden"); await a.moveXY(330, 480, 1000); await sleep(500);
        await a.atPhrase("a header at the top"); await a.focus("main .print-only", { pad: 8, fx: 0.25 });
        await a.atPhrase("says who prepared it"); await a.moveTo("main .print-only .text-right", { fx: 0.5 });
        await a.atPhrase("Every chart from the screen"); await a.clear();
        await a.moveXY(780, 520, 1100); await sleep(300); await a.moveXY(1150, 860, 1300);
      },
      save: async () => {
        await a.atPhrase("Daniel selects Save", 0.6);
        await a.closePreview("save");
      },
    },
    "scene-4": {
      async setup() { await p.evaluate(() => scrollTo(0, 0)); await a.moveXY(1300, 520, 10); },
      intro: async () => {
        await sleep(300);
        await a.atPhrase("with every account in the company"); await a.focus(kpi(0), { pad: 6, fx: 0.3 });
        await a.atPhrase("each person should only see"); await a.clear();
      },
      signout: async () => {
        await a.focus('aside form button:has-text("Sign out")', { pad: 5, hold: 500 });
        await a.clear(); await a.click('aside form button:has-text("Sign out")');
        await p.waitForURL("**/login", { timeout: 15000 }); await p.waitForLoadState("networkidle"); await sleep(400);
      },
      login: async () => {
        await sleep(300);
        await signIn(CSM_EMAIL);
      },
      open: async () => {
        await a.focus("aside nav", { pad: 8, fx: 0.4, fy: 0.3, hold: 300 });
        await a.atPhrase("The Company Admin tools"); await a.moveXY(120, 340, 900);
        await a.atPhrase("He selects Dashboard", 0.3); await a.clear();
        await openDashboard();
      },
    },
    "scene-5": {
      async setup() { await p.evaluate(() => scrollTo(0, 0)); await a.moveXY(1300, 520, 10); },
      kpis: async () => {
        await sleep(300); await a.focus("main h1", { pad: 8, fx: 0.4, hold: 300 });
        await a.atPhrase("But look at the numbers"); await a.focus(kpis, { pad: 8, fx: 0.1, hold: 300 });
        await a.atPhrase("Marcus sees three accounts"); await a.focus(kpi(0), { pad: 6, fx: 0.3 });
        await a.atPhrase("just one at-risk renewal"); await a.focus(kpi(2), { pad: 6, fx: 0.3 });
      },
      distribution: async () => {
        await a.focus(DIST, { pad: 8, fx: 0.25, fy: 0.15, hold: 200 });
        await a.atPhrase("two Green"); await a.hoverDonut("Green");
        await a.atPhrase("and one Red"); await a.hoverDonut("Red", 900); await a.untip();
      },
      units: async () => {
        await a.focus(UNITS, { pad: 8, fx: 0.3, fy: 0.15, hold: 200 });
        await a.atPhrase("shows only Enterprise"); await a.hoverTip(bar("Enterprise · Green"));
        await a.atPhrase("simply aren't part of his view"); await a.untip(); await a.moveTo(`${UNITS} div.space-y-1\\.5`, { fx: 0.5, dy: 50 });
      },
      renewals: async () => {
        await a.clear(); await a.scrollToEl(RENEW, 330, 1200);
        await a.focus(RENEW, { pad: 8, fx: 0.3, fy: 0.12, hold: 200 });
        await a.atPhrase("one Red renewal"); await a.hoverTip(bar("31–60d · Red"));
        await a.atPhrase("two healthy renewals"); await a.hoverTip(bar("> 90d · Green"));
        await sleep(900); await a.untip();
      },
      drivers: async () => {
        await a.clear(); await a.scrollToEl(DRIVERS, 110, 1200);
        await a.focus(DRIVERS, { pad: 8, fx: 0.3, fy: 0.15, hold: 300 });
        await a.atPhrase("only the warning signs"); await a.hoverTip(bar("Renewal at risk"), { fx: 0.6 });
        await a.atPhrase("so he knows exactly"); await a.untip();
      },
      export: async () => {
        await a.clear(); await a.scrollTop(1200);
        await a.focus(exportBtn, { pad: 8, hold: 400 });
        await a.exportPdf();
        await a.atPhrase("And notice the header"); await a.focus("main .print-only", { pad: 8, fx: 0.25 });
        await a.atPhrase("only the accounts visible to him"); await a.moveTo("main .print-only .text-xs", { fx: 0.45 });
        await sleep(1600); await a.clear();
        await a.closePreview("cancel");
      },
      wrap: async () => {
        await sleep(300);
        await a.atPhrase("A Company Admin sees every team"); await a.moveXY(1000, 600, 1200);
        await a.atPhrase("Each manager automatically"); await a.focus(kpi(0), { pad: 6, fx: 0.3 });
        await a.atPhrase("That keeps everyone focused"); await a.clear(); await a.focus('header[aria-label="Signed-in user"] > div.min-w-0', { pad: 6, fy: 1.9 });
        await sleep(1800); await a.clear(); await a.moveXY(1500, 640, 1200);
      },
    },
  };
}

/** The real Export to PDF output (the browser's print-to-PDF with the app's print styles), off camera, for qa/. */
async function savePdf(context, who) {
  const pg = await context.newPage();
  try {
    await pg.goto(BASE + "/w/dashboard"); await pg.waitForLoadState("networkidle");
    await pg.evaluate(() => document.querySelectorAll("#__cur,#__ring").forEach((e) => e.remove()));
    await pg.pdf({ path: path.join(DIR.qa, `dashboard-export-${who}.pdf`), preferCSSPageSize: true, printBackground: true });
    log(`  saved qa/dashboard-export-${who}.pdf`);
  } finally { await pg.close(); }
}

async function recordScenes(clips, only) {
  const browser = await chromium.launch({ args: ["--hide-scrollbars", "--force-color-profile=srgb", "--font-render-hinting=none"] });
  const issues = [];
  const report = {};
  try {
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: "en-US", timezoneId: "America/New_York" });
    await context.addInitScript(PAGE_HELPERS);
    const page = await context.newPage();
    page.on("console", (m) => { if (m.type() === "error") issues.push({ type: "console", text: m.text(), url: page.url() }); });
    page.on("pageerror", (e) => issues.push({ type: "pageerror", text: e.message, url: page.url() }));
    page.on("response", (r) => { if (r.status() >= 400) issues.push({ type: "http", text: `${r.status()} ${r.url()}` }); });
    const a = makeActor(page);
    const plan = storyboard(a);
    for (const [si, scene] of SCENES.entries()) {
      const skip = only && !only.includes(si + 1);
      if (skip && si > 0) { log(`Scene ${si + 1}: replaying silently (not re-recorded)`); }
      await plan[scene.id].setup();
      const rec = new Recorder(page, path.join(DIR.work, `frames-${scene.id}`));
      const t0 = skip ? now() : await rec.start();
      if (!skip) log(`Scene ${si + 1}: ${scene.title}`);
      await sleep((si === 0 ? PREROLL_FIRST : PREROLL) * 1000);
      const cues = [];
      for (const key of Object.keys(scene.beats)) {
        const id = `${scene.id}-${key}`;
        const at = now() - t0;
        cues.push({ id, at: +at.toFixed(3), dur: clips[id].dur });
        a.setBeat(now(), clips[id].dur, clips[id].text);
        try { await plan[scene.id][key](); }
        catch (e) { await page.screenshot({ path: path.join(DIR.qa, `failed-${id}.png`) }).catch(() => {}); throw new Error(`Beat ${id} failed: ${e.message}`); }
        const rest = at + clips[id].dur + GAP - (now() - t0);
        if (rest > 0) await sleep(rest * 1000);
        else if (rest < -0.3) log(`  ${id}: action ran ${(-rest).toFixed(1)} s past its narration`);
      }
      await sleep(TAIL * 1000);
      if (skip) continue;
      await rec.stop();
      const video = path.join(DIR.work, `${scene.id}-video.mp4`);
      const { frames, len } = rec.encode(video, { fadeIn: si === 0 ? FADE_IN : 0 });
      fs.writeFileSync(path.join(DIR.scenes, `${scene.id}.cues.json`), JSON.stringify({ length: +len.toFixed(3), cues }, null, 2));
      sceneWithVoice(scene.id, video, cues, len);
      report[scene.id] = { length: +len.toFixed(2), frames };
      log(`  ${scene.id}: ${len.toFixed(1)} s, ${frames} captured frames`);
      if (scene.id === "scene-3") await savePdf(context, "company-admin-daniel");
      if (scene.id === "scene-5") await savePdf(context, "csm-marcus");
    }
    await context.close();
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(DIR.qa, "browser-issues.json"), JSON.stringify(issues, null, 2));
  return { issues, report };
}

/** scenes/scene-N.mp4 = the scene's picture with its own narration, so one scene can be reviewed or swapped alone. */
function sceneWithVoice(id, video, cues, len) {
  const inputs = cues.flatMap((c) => ["-i", path.join(DIR.audio, `${c.id}.mp3`)]);
  const f = cues.map((c, i) => `[${i + 1}:a]aresample=48000,adelay=${Math.round(c.at * 1000)}:all=1[a${i}]`);
  f.push(`${cues.map((_, i) => `[a${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,apad,atrim=0:${len.toFixed(3)}[aout]`);
  ffmpeg(["-i", video, ...inputs, "-filter_complex", f.join(";"), "-map", "0:v", "-map", "[aout]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ac", "2", path.join(DIR.scenes, `${id}.mp4`)]);
}

// ------------------------------------------------------------------ 4. section cards
const LOGO_SVG = fs.readFileSync(path.join(APP, "public", "brand-logo.svg"), "utf8");
function cardHtml({ num, title, from, to, outro }) {
  return `<!doctype html><html><head><style>
  *{box-sizing:border-box;margin:0}
  html,body{width:${W}px;height:${H}px;background:${SLATE};overflow:hidden;font-family:"Segoe UI",ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
  .wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .glow{position:absolute;left:50%;top:44%;width:1100px;height:1100px;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(79,70,229,.16),rgba(79,70,229,0) 62%)}
  .logo{width:84px;height:84px;border-radius:18px;overflow:hidden;box-shadow:0 10px 40px rgba(79,70,229,.35)}
  .logo svg{width:100%;height:100%;display:block}
  .eyebrow{margin-top:30px;color:#94A3B8;font-size:20px;font-weight:600;letter-spacing:.22em;text-transform:uppercase}
  .num{margin-top:38px;color:#818CF8;font-size:30px;font-weight:600;letter-spacing:.18em}
  .title{margin-top:12px;color:#F8FAFC;font-size:64px;font-weight:600;letter-spacing:-.01em;text-align:center;max-width:1500px;line-height:1.15}
  .bar{margin-top:56px;width:520px;height:6px;border-radius:6px;background:#1E293B;overflow:hidden}
  .fill{height:100%;width:${from}%;background:linear-gradient(90deg,#6366F1,${INDIGO});border-radius:6px}
  .step{margin-top:16px;color:#64748B;font-size:18px;letter-spacing:.06em}
  .in{opacity:0;transform:translateY(14px)}
  .go .in{animation:rise .8s cubic-bezier(.2,.7,.2,1) forwards}
  .go .d1{animation-delay:.35s}.go .d2{animation-delay:.5s}.go .d3{animation-delay:.62s}.go .d4{animation-delay:.74s}.go .d5{animation-delay:.86s}
  .go .fill{transition:width 1.9s cubic-bezier(.4,0,.2,1) 1.0s;width:${to}%}
  .go .glow{animation:breathe 4s ease-in-out forwards}
  @keyframes rise{to{opacity:1;transform:none}}
  @keyframes breathe{from{opacity:.4}to{opacity:1}}
  </style></head><body><div class="wrap" id="w"><div class="glow"></div>
  <div class="logo in d1">${LOGO_SVG}</div>
  <div class="eyebrow in d2">Module ${MODULE.number} · ${MODULE.title}</div>
  ${outro ? `<div class="num in d3">MODULE COMPLETE</div>` : `<div class="num in d3">${num}</div>`}
  <div class="title in d4">${title}</div>
  <div class="in d5" style="display:flex;flex-direction:column;align-items:center"><div class="bar"><div class="fill"></div></div>
  <div class="step">${outro ? "4 of 4 sections" : `Section ${Number(num)} of 4`}</div></div>
  </div></body></html>`;
}
async function renderCards() {
  const browser = await chromium.launch({ args: ["--force-color-profile=srgb"] });
  const out = [];
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const specs = SCENES.slice(1).map((s, i) => ({ id: `card-0${i + 1}`, num: String(i + 1).padStart(2, "0"), title: s.card, from: i * 25, to: (i + 1) * 25 }));
    specs.push({ id: "card-outro", title: MODULE.title, from: 100, to: 100, outro: true });
    for (const s of specs) {
      await page.setContent(cardHtml(s)); await page.evaluate(() => document.fonts.ready); await sleep(300);
      const rec = new Recorder(page, path.join(DIR.work, `frames-${s.id}`));
      await rec.start();
      await page.evaluate(() => document.getElementById("w").classList.add("go"));
      await sleep(CARD_SECONDS * 1000 + 100);
      await rec.stop(); rec.t1 = rec.t0 + CARD_SECONDS;
      const file = path.join(DIR.cards, `${s.id}.mp4`);
      rec.encode(file);
      out.push(file);
      log(`Card ${s.id}: ${s.title}`);
    }
  } finally { await browser.close(); }
  return out;
}

// ------------------------------------------------------------------ 5. assemble: picture, voice, music
function findMusic() {
  const docs = path.join(APP, "docs");
  const f = fs.readdirSync(docs).find((n) => /^paulyudin-business-508964\.(mp3|wav|m4a)$/i.test(n));
  if (!f) throw new Error("Background music paulyudin-business-508964.(mp3|wav|m4a) not found in docs/");
  return path.join(docs, f);
}
function loudnormArgs(input, target, extra = []) {
  const probe = ffmpeg(["-i", input, ...extra, "-af", `loudnorm=I=${target}:TP=-2:LRA=11:print_format=json`, "-f", "null", "-"]);
  const j = JSON.parse(probe.slice(probe.lastIndexOf("{"), probe.lastIndexOf("}") + 1));
  return `loudnorm=I=${target}:TP=-2:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
}

function assemble() {
  const segs = [];
  for (const [i, s] of SCENES.entries()) {
    if (i > 0) segs.push({ kind: "card", file: path.join(DIR.cards, `card-0${i}.mp4`) });
    segs.push({ kind: "scene", id: s.id, file: path.join(DIR.scenes, `${s.id}.mp4`) });
  }
  segs.push({ kind: "outro", file: path.join(DIR.cards, "card-outro.mp4") });
  const blank = path.join(DIR.work, "blank.mp4");
  ffmpeg(["-f", "lavfi", "-i", `color=c=${SLATE}:s=${W}x${H}:r=${FPS}:d=${BLANK_SECONDS + OUTRO_XFADE}`, ...X264, blank]);
  segs.push({ kind: "blank", file: blank });
  for (const s of segs) s.dur = duration(s.file);

  // timeline: each join is a cross-dissolve, so every segment starts XFADE before the previous one ends
  let t = 0;
  for (let i = 0; i < segs.length; i++) {
    segs[i].start = t;
    const x = i + 1 < segs.length ? (segs[i + 1].kind === "blank" ? OUTRO_XFADE : XFADE) : 0;
    segs[i].xOut = x;
    t += segs[i].dur - x;
  }
  const total = t;
  log(`Timeline ${total.toFixed(1)} s (${segs.map((s) => `${s.kind}:${s.dur.toFixed(1)}`).join(" ")})`);

  // picture
  const vf = [];
  let last = "[0:v]", acc = segs[0].dur;
  for (let i = 1; i < segs.length; i++) {
    const x = segs[i - 1].xOut, off = acc - x;
    vf.push(`${last}[${i}:v]xfade=transition=fade:duration=${x}:offset=${off.toFixed(3)}[v${i}]`);
    last = `[v${i}]`; acc = off + segs[i].dur;
  }
  const picture = path.join(DIR.work, "picture.mp4");
  fs.writeFileSync(path.join(DIR.work, "video-filter.txt"), vf.join(";\n"));
  log("Joining scenes and cards…");
  ffmpeg([...segs.flatMap((s) => ["-i", s.file]), "-filter_complex_script", path.join(DIR.work, "video-filter.txt"), "-map", last, ...X264, "-an", picture]);

  // voice: every cue at its absolute time, then normalised to VOICE_LUFS
  const cues = [];
  for (const s of segs.filter((x) => x.kind === "scene")) {
    const meta = JSON.parse(fs.readFileSync(path.join(DIR.scenes, `${s.id}.cues.json`), "utf8"));
    for (const c of meta.cues) cues.push({ ...c, abs: s.start + c.at, file: path.join(DIR.audio, `${c.id}.mp3`) });
  }
  const voiceRaw = path.join(DIR.work, "voice-raw.wav"), voiceTrack = path.join(DIR.work, "voice.wav");
  const af = cues.map((c, i) => `[${i}:a]aresample=48000,adelay=${Math.round(c.abs * 1000)}:all=1[a${i}]`);
  af.push(`${cues.map((_, i) => `[a${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,apad,atrim=0:${total.toFixed(3)}[out]`);
  fs.writeFileSync(path.join(DIR.work, "voice-filter.txt"), af.join(";\n"));
  ffmpeg([...cues.flatMap((c) => ["-i", c.file]), "-filter_complex_script", path.join(DIR.work, "voice-filter.txt"), "-map", "[out]", "-ac", "1", "-ar", "48000", voiceRaw]);
  ffmpeg(["-i", voiceRaw, "-af", `highpass=f=70,${loudnormArgs(voiceRaw, VOICE_LUFS)},aresample=48000`, "-ac", "1", "-ar", "48000", voiceTrack]);

  // music: trim edge silence, loop with 3 s crossfades, normalise, then ride the volume envelope
  const src = findMusic();
  const clean = path.join(DIR.work, "music-clean.wav");
  ffmpeg(["-i", src, "-af", "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse", "-ar", "48000", "-ac", "2", clean]);
  const mLen = duration(clean), XF = 3;
  const copies = Math.ceil((total + 2) / (mLen - XF)) + 1;
  const loopF = [];
  let ml = "[0:a]";
  for (let i = 1; i < copies; i++) { loopF.push(`${ml}[${i}:a]acrossfade=d=${XF}:c1=tri:c2=tri[m${i}]`); ml = `[m${i}]`; }
  const looped = path.join(DIR.work, "music-loop.wav");
  ffmpeg([...Array.from({ length: copies }, () => ["-i", clean]).flat(), "-filter_complex", (loopF.length ? loopF.join(";") + ";" : "") + `${ml}atrim=0:${(total + 1).toFixed(3)}[o]`, "-map", "[o]", looped]);
  const musicNorm = path.join(DIR.work, "music-norm.wav");
  ffmpeg(["-i", looped, "-af", loudnormArgs(looped, MUSIC_LUFS), "-ar", "48000", "-ac", "2", musicNorm]);

  const F = 0.9; // fade length of every swell and duck
  const windows = segs.filter((s) => s.kind === "card").map((s) => [s.start - 0.2, s.start + s.dur + 0.3]);
  const outro = segs.find((s) => s.kind === "outro");
  const win = (a, b) => `min(clip((t-${a.toFixed(3)})/${F},0,1),clip((${b.toFixed(3)}-t)/${F},0,1))`;
  const swell = [...windows.map(([a, b]) => win(a, b)), `clip((t-${(outro.start - 0.2).toFixed(3)})/${F},0,1)`].join("+");
  const env = `(${MUSIC_DUCK}+(${MUSIC_SWELL - MUSIC_DUCK})*(${swell}))*clip(t/1.5,0,1)*clip((${total.toFixed(3)}-t)/2.4,0,1)`;
  fs.writeFileSync(path.join(DIR.qa, "music-envelope.json"), JSON.stringify({ duck: MUSIC_DUCK, swell: MUSIC_SWELL, fade: F, cardWindows: windows, outroFrom: outro.start - 0.2, fadeOutTo: total, expression: env }, null, 2));
  const musicTrack = path.join(DIR.work, "music.wav");
  ffmpeg(["-i", musicNorm, "-af", `volume=eval=frame:volume='${env}',atrim=0:${total.toFixed(3)}`, "-ar", "48000", "-ac", "2", musicTrack]);

  // final mix + mux
  log("Mixing and encoding module-02-dashboard.mp4…");
  ffmpeg(["-i", picture, "-i", voiceTrack, "-i", musicTrack,
    "-filter_complex", "[1:a]pan=stereo|c0=0.7071*c0|c1=0.7071*c0[v];[v][2:a]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.89:level=false[a]",
    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", total.toFixed(3), OUT]);

  const timeline = segs.map((s) => ({ kind: s.kind, id: s.id ?? path.basename(s.file, ".mp4"), start: +s.start.toFixed(2), end: +(s.start + s.dur).toFixed(2) }));
  fs.writeFileSync(path.join(DIR.qa, "timeline.json"), JSON.stringify({ total: +total.toFixed(2), segments: timeline, cues: cues.map((c) => ({ id: c.id, start: +c.abs.toFixed(2), end: +(c.abs + c.dur).toFixed(2) })) }, null, 2));
  return { total, segs, cues, voiceTrack, musicTrack };
}

// ------------------------------------------------------------------ 6. checks
function ebur(file, extra = []) {
  const e = ffmpeg(["-i", file, ...extra, "-af", "ebur128=peak=true", "-f", "null", "-"]);
  const s = e.slice(e.lastIndexOf("Summary:"));
  const num = (re) => Number(re.exec(s)?.[1]);
  return { I: num(/I:\s+(-?[\d.]+) LUFS/), LRA: num(/LRA:\s+(-?[\d.]+) LU/), peak: num(/Peak:\s+(-?[\d.]+) dBFS/) };
}
function meanVolume(file, from, to) {
  const e = ffmpeg(["-ss", from.toFixed(2), "-t", (to - from).toFixed(2), "-i", file, "-af", "volumedetect", "-f", "null", "-"]);
  return Number(/mean_volume: (-?[\d.]+) dB/.exec(e)?.[1]);
}
function verify({ total, segs, cues, voiceTrack, musicTrack }, browser) {
  const info = spawnSync(ffmpegPath, ["-hide_banner", "-i", OUT], { encoding: "utf8" }).stderr;
  const qa = {
    file: OUT, duration: +duration(OUT).toFixed(2),
    video: /Video: ([^\n]+)/.exec(info)?.[1]?.trim(), audio: /Audio: ([^\n]+)/.exec(info)?.[1]?.trim(),
    loudness: { final: ebur(OUT), voiceStem: ebur(voiceTrack), musicStem: ebur(musicTrack) },
    music: {},
    browserIssues: browser?.issues?.length ?? "not re-recorded",
  };
  // music level under narration vs on the cards (mean volume of the music stem, dB)
  const under = cues.slice(0, 6).map((c) => meanVolume(musicTrack, c.start ?? c.abs, (c.start ?? c.abs) + Math.min(4, c.dur)));
  const cards = segs.filter((s) => s.kind === "card").map((s) => meanVolume(musicTrack, s.start + 0.9, s.start + s.dur - 0.9));
  const voiceMean = cues.slice(0, 6).map((c) => meanVolume(voiceTrack, c.abs, c.abs + Math.min(4, c.dur)));
  const avg = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  qa.music = { underVoiceMeanDb: avg(under), onCardsMeanDb: avg(cards), voiceMeanDb: avg(voiceMean), voiceAboveMusicDb: +(avg(voiceMean) - avg(under)).toFixed(1), swellOverDuckDb: +(avg(cards) - avg(under)).toFixed(1) };

  // key frames: middle of every card, and three points in every scene
  const framesDir = path.join(DIR.qa, "frames");
  fs.rmSync(framesDir, { recursive: true, force: true }); fs.mkdirSync(framesDir, { recursive: true });
  const shots = [];
  for (const s of segs) {
    const pts = s.kind === "scene" ? [0.15, 0.5, 0.85] : s.kind === "blank" ? [0.8] : [0.6];
    pts.forEach((k, j) => shots.push({ t: s.start + s.dur * k, name: `${String(shots.length + 1).padStart(2, "0")}-${s.id ?? path.basename(s.file, ".mp4")}-${j + 1}` }));
  }
  for (const s of shots) ffmpeg(["-ss", s.t.toFixed(2), "-i", OUT, "-frames:v", "1", "-q:v", "2", path.join(framesDir, `${s.name}.jpg`)]);
  qa.frames = shots.map((s) => ({ ...s, t: +s.t.toFixed(2) }));
  fs.writeFileSync(path.join(DIR.qa, "qa-report.json"), JSON.stringify(qa, null, 2));
  log(JSON.stringify(qa, null, 2));
}

// ------------------------------------------------------------------ main
(async () => {
  const onlyAssemble = process.env.ONLY === "assemble";
  const only = process.env.SCENES ? process.env.SCENES.split(",").map(Number) : null;
  let browser = null;
  if (!onlyAssemble) {
    if (!BASE) throw new Error("Set BASE_URL to the scratch server, e.g. http://localhost:3100");
    if (/:3000$/.test(BASE)) throw new Error("Refusing :3000: run the walkthrough against a scratch server only");
    const ping = await fetch(BASE + "/login").catch(() => null);
    if (!ping?.ok) throw new Error(`Retentia is not reachable at ${BASE}`);
    const clips = await voice();
    browser = await recordScenes(clips, only);
    if (!only || !fs.existsSync(path.join(DIR.cards, "card-outro.mp4"))) await renderCards();
  }
  const mix = assemble();
  verify(mix, browser);
  fs.rmSync(path.join(DIR.work), { recursive: true, force: true });
  log(`Done: ${OUT}`);
})().catch((e) => { console.error(e); process.exit(1); });
