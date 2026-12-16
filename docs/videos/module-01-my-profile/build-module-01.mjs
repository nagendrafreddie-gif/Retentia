// Retentia walkthrough video, Module 1: My Profile & Account Settings.
//
//   1. voices every narration beat (narration.mjs) with Microsoft Edge neural TTS (en-US-JennyNeural, -9% rate)
//   2. drives the running app with Playwright (1920x1080) and captures each scene losslessly-ish via the
//      Chrome DevTools screencast (JPEG q95 frames + real timestamps) -> scenes/scene-N.mp4 (with its own voice)
//   3. renders the 3.5-4 s section cards and the outro on Retentia's slate/indigo palette -> cards/*.mp4
//   4. joins everything with 0.6 s cross-dissolves, lays the voice on its cue times, loops the background
//      music and rides its volume (ducked under the voice, swelled on cards and the outro)
//   5. writes module-01-my-profile.mp4 (1920x1080, 30 fps, H.264 High + AAC 48 kHz) and qa/ checks
//
// The app must already be running against a SCRATCH copy of the database (never the live data/retentia.db):
//   node docs/videos/module-01-my-profile/prepare-scratch-db.cjs <scratch>/data/retentia.db
//   $env:RETENTIA_DB_PATH="<scratch>/data/retentia.db"; node node_modules/next/dist/bin/next start -p 3100
//   $env:BASE_URL="http://localhost:3100"; node docs/videos/module-01-my-profile/build-module-01.mjs
//
// Env: BASE_URL (required, must not be :3000), DEMO_EMAIL, DEMO_PASSWORD, NEW_PASSWORD, VOICE, RATE,
//      ONLY=assemble  (re-mix and re-encode from the existing scenes/ and cards/ without re-recording)
//      SCENES=3,4     (re-record only these scenes; the rest are reused from scenes/)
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
const EMAIL = process.env.DEMO_EMAIL || "daniel.ortiz@acmecloud.demo";
const PASSWORD = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());
const NEW_PASSWORD = process.env.NEW_PASSWORD || "Acme@Secure2027";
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
const OUT = path.join(HERE, "module-01-my-profile.mp4");
for (const d of Object.values(DIR)) fs.mkdirSync(d, { recursive: true });

const log = (...a) => console.log(`[m01 ${new Date().toISOString().slice(11, 19)}]`, ...a);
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
  if (window.__m01) return;
  const css = \`
    #__cur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
    #__ring{position:fixed;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;border:3px solid rgba(79,70,229,.9);z-index:2147483646;pointer-events:none;opacity:0}
    .__hl{position:absolute;z-index:2147483640;pointer-events:none;border:2.5px solid #4F46E5;border-radius:12px;
      box-shadow:0 0 0 6px rgba(79,70,229,.14),0 10px 30px rgba(79,70,229,.18);opacity:0;transition:opacity .45s ease, transform .45s ease;transform:scale(1.015)}
    .__hl.on{opacity:1;transform:scale(1)}
    #__dd{position:absolute;z-index:2147483641;background:#fff;border:1px solid #CBD5E1;border-radius:8px;box-shadow:0 12px 32px rgba(15,23,42,.18);
      font:14px/1.2 ui-sans-serif,system-ui,"Segoe UI",sans-serif;color:#0F172A;padding:4px 0;overflow:hidden;opacity:0;transform:translateY(-4px);transition:opacity .2s ease,transform .2s ease}
    #__dd.on{opacity:1;transform:none}
    #__dd .g{padding:7px 12px 4px;font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#64748B}
    #__dd .o{padding:7px 14px;white-space:nowrap}
    #__dd .o.hi{background:#4F46E5;color:#fff}
    #__dd .o.cur{font-weight:600}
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
  window.__m01 = {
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
    // A drawn stand-in for the native <select> popup (the OS popup never reaches the screen recording).
    openList(sel, opts = {}) {
      this.closeList(true);
      const r = sel.getBoundingClientRect();
      const box = document.createElement("div"); box.id = "__dd";
      Object.assign(box.style, { left: r.left + scrollX + "px", top: r.bottom + scrollY + 4 + "px", minWidth: r.width + "px" });
      let n = 0;
      const add = (o) => { if (n >= (opts.max || 99)) return; const d = document.createElement("div"); d.className = "o" + (o.selected ? " cur" : ""); d.dataset.v = o.value; d.textContent = o.textContent; box.appendChild(d); n++; };
      for (const ch of sel.children) {
        if (ch.tagName === "OPTGROUP") {
          if (n >= (opts.max || 99)) break;
          const g = document.createElement("div"); g.className = "g"; g.textContent = ch.label; box.appendChild(g);
          for (const o of ch.children) add(o);
        } else add(ch);
      }
      // like the native popup: never past the bottom of the window, scroll inside instead
      box.style.maxHeight = Math.min(460, innerHeight - r.bottom - 16) + "px"; box.style.overflowY = "auto";
      document.body.appendChild(box); requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("on")));
    },
    /** smoothly scroll the open list so this row sits in its middle */
    reveal(el, ms = 700) {
      return new Promise((res) => {
        const box = document.getElementById("__dd"); const s0 = box.scrollTop;
        const to = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2));
        const t0 = performance.now();
        const step = (t) => { const k = Math.min(1, (t - t0) / ms); box.scrollTop = s0 + (to - s0) * ease(k); k < 1 ? requestAnimationFrame(step) : res(); };
        requestAnimationFrame(step);
      });
    },
    hoverList(v) { document.querySelectorAll("#__dd .o").forEach((d) => d.classList.toggle("hi", d.dataset.v === v)); },
    closeList(now) { const b = document.getElementById("__dd"); if (!b) return; if (now) return b.remove(); b.classList.remove("on"); setTimeout(() => b.remove(), 220); },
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
    async highlight(t, pad = 10) { await a.loc(t).evaluate((el, pad) => window.__m01.highlight(el, pad), pad); },
    async clear() { await page.evaluate(() => window.__m01.clear()); await sleep(250); },
    async focus(t, { pad = 10, hold = 900, move = true, fx, fy } = {}) {
      await a.clear(); if (move) await a.moveTo(t, { fx, fy }); await a.highlight(t, pad); await sleep(hold);
    },
    /** smooth scroll so the element's top sits `top` px below the viewport top */
    async scrollToEl(t, top = 110, ms = 1100) {
      const y = await a.loc(t).evaluate((el, top) => el.getBoundingClientRect().top + scrollY - top, top);
      await page.evaluate(([y, ms]) => window.__m01.scrollTo(y, ms), [y, ms]); await sleep(250);
    },
    async scrollTop(ms = 1000) { await page.evaluate((ms) => window.__m01.scrollTo(0, ms), ms); await sleep(250); },
    async pickFromList(sel, value, { max, via = [] } = {}) {
      await a.click(sel); await sleep(150);
      await a.loc(sel).evaluate((el, max) => window.__m01.openList(el, { max }), max); await sleep(650);
      for (const v of [...via, value]) {
        const row = page.locator(`#__dd .o[data-v="${v}"]`);
        await a.moveTo(row, { fx: 0.3 }); await page.evaluate((v) => window.__m01.hoverList(v), v); await sleep(v === value ? 700 : 380);
      }
      await page.mouse.down(); await sleep(80); await page.mouse.up();
      await page.evaluate(() => window.__m01.closeList()); await a.loc(sel).selectOption(value); await sleep(700);
    },
    /** date fields order their segments by the OS locale, not the browser language: probe once, off screen */
    async probeDate() {
      await page.evaluate(() => { const i = document.createElement("input"); i.type = "date"; i.id = "__probe"; i.style.cssText = "position:fixed;left:-500px;top:0"; document.body.appendChild(i); i.focus(); });
      await page.keyboard.type("03152021");
      a.dmy = (await page.evaluate(() => { const v = document.getElementById("__probe").value; document.getElementById("__probe").remove(); return v; })) !== "2021-03-15";
      log(`  date fields use ${a.dmy ? "dd-mm-yyyy" : "mm-dd-yyyy"}`);
    },
    /** types an ISO date into a native date field in whatever segment order the browser shows (mm-dd or dd-mm) */
    async typeDate(t, iso) {
      const [y, m, d] = iso.split("-");
      if (a.dmy === undefined) await a.probeDate();
      const dmy = a.dmy;
      await a.click(t, { fx: 0.06 });
      for (const part of dmy ? [d, m, y] : [m, d, y]) { await page.keyboard.type(part, { delay: 170 }); await sleep(260); }
      const v = await a.loc(t).inputValue();
      if (v !== iso) throw new Error(`date field shows ${v}, expected ${iso}`);
      await sleep(300); await page.keyboard.press("Tab"); await sleep(300);
    },
    pos: () => ({ mx, my }),
  };
  return a;
}

// ------------------------------------------------------------------ 3. the storyboard
function storyboard(a) {
  const p = a.page;
  const card = (h) => `main .card:has(h2:has-text("${h}"))`;
  const header = 'header[aria-label="Signed-in user"]';
  const badge = `${header} a[href="/w/profile"]`;
  return {
    "scene-1": {
      async setup() { await p.goto(BASE + "/login"); await p.waitForLoadState("networkidle"); await a.moveXY(1180, 640, 10); },
      intro: async () => {
        await sleep(900); await a.focus("div.rounded-xl.bg-white", { pad: 14, move: false, hold: 300 });
        await a.atPhrase("Everything you'll see"); await a.moveTo("h1", { dy: 0 }); await sleep(400);
        await a.moveTo("p.muted"); await sleep(1200); await a.clear();
      },
      login: async () => {
        await a.atPhrase("Daniel types", 0.6);
        await a.type("#email", EMAIL, 75, { fx: 0.3 });
        await a.type("#password", PASSWORD, 120, { fx: 0.3 });
        await sleep(500);
        await a.click("button[type=submit]");
        await p.waitForURL(/\/w$/, { timeout: 20000 }); await p.waitForLoadState("networkidle"); await sleep(600);
      },
      overview: async () => {
        await a.focus("aside nav", { pad: 8, fx: 0.4, fy: 0.3, hold: 400 });
        await a.atPhrase("In the top right corner"); await a.focus(header + " > div.min-w-0", { pad: 6, fy: 1.9 });
        await a.atPhrase("a small round profile badge"); await a.focus(badge, { pad: 6 });
        await a.atPhrase("That badge is our doorway"); await sleep(1400); await a.clear();
      },
    },
    "scene-2": {
      async setup() { await a.moveXY(1300, 520, 10); },
      open: async () => {
        await sleep(400); await a.focus(badge, { pad: 6, hold: 600 });
        await a.atPhrase("The second is the My profile link"); await a.focus('aside a[href="/w/profile"]', { pad: 6, fx: 0.3 });
        await a.atPhrase("Both open the same page", 0.3); await sleep(300); await a.clear();
        await a.click('aside a[href="/w/profile"]', { fx: 0.3 });
        await p.waitForURL("**/w/profile"); await p.waitForLoadState("networkidle"); await sleep(500);
      },
      tour: async () => {
        await a.focus("main .card >> nth=0", { pad: 8, fx: 0.25 });
        await a.atPhrase("Next is your profile photo"); await a.focus(card("Profile photo"), { pad: 8, fx: 0.25 });
        await a.atPhrase("Then come your personal"); await a.clear(); await a.scrollToEl(card("Personal"), 200, 1200);
        await a.focus(card("Personal"), { pad: 8, fx: 0.25, fy: 0.2 });
        await a.atPhrase("And at the bottom"); await a.clear(); await a.scrollToEl(card("Change password"), 380, 1200);
        await a.focus(card("Change password"), { pad: 8, fx: 0.25 });
        await a.atPhrase("Everything about you"); await a.clear(); await a.scrollTop(1400);
      },
    },
    "scene-3": {
      async setup() { await p.evaluate(() => scrollTo(0, 0)); await a.moveXY(1300, 520, 10); },
      intro: async () => {
        await sleep(300); await a.focus(card("Profile photo"), { pad: 8, fx: 0.2, fy: 0.2, hold: 500 });
        await a.atPhrase("so Retentia shows his initials"); await a.focus(`${card("Profile photo")} span[aria-label$="(no photo)"]`, { pad: 8 });
        await a.atPhrase("Notice the small camera icon"); await a.focus(badge, { pad: 6 });
        await sleep(1200); await a.clear();
      },
      pick: async () => {
        await a.focus(`${card("Profile photo")} div:has(> div.label:text-is("Male avatars"))`, { pad: 6, fx: 0.15, hold: 300 });
        await a.atPhrase("a set of female"); await a.focus(`${card("Profile photo")} div:has(> div.label:text-is("Female avatars"))`, { pad: 6, fx: 0.15 });
        await a.atPhrase("Daniel picks this one", 0.6); await a.clear();
        await a.moveTo('button[aria-label="Use Male avatar 2"]'); await sleep(500);
        await a.click('button[aria-label="Use Male avatar 2"]');
        await p.getByText("Avatar updated.").waitFor({ timeout: 10000 });
        await a.atPhrase("the preview updates"); await a.focus(`${card("Profile photo")} img[alt$="profile photo"]`, { pad: 8 });
        await sleep(800); await a.clear();
      },
      header: async () => { await sleep(300); await a.focus(badge, { pad: 6, hold: 1600 }); await a.clear(); },
      upload: async () => {
        await a.focus(`${card("Profile photo")} label[for=avatar-file]`, { pad: 6 });
        await a.atPhrase("Retentia accepts"); await a.focus(`${card("Profile photo")} span:has-text("up to 2 MB")`, { pad: 6 });
        await a.atPhrase("Remove photo takes you back"); await a.focus(`${card("Profile photo")} button:has-text("Remove photo")`, { pad: 6 });
        await sleep(1500); await a.clear();
      },
    },
    "scene-4": {
      async setup() { await a.probeDate(); await p.evaluate(() => scrollTo(0, 0)); await a.scrollToEl(card("Personal"), 90, 10); await a.moveXY(1300, 520, 10); },
      intro: async () => { await sleep(300); await a.focus(card("Personal"), { pad: 8, fx: 0.2, fy: 0.15, hold: 2500 }); await a.atPhrase("you can come back"); await a.clear(); },
      designation: async () => {
        await a.focus("#p-designation", { pad: 5, fx: 0.2, hold: 300 });
        await a.atPhrase("Daniel enters", 0.6); await a.clear();
        await a.type("#p-designation", "Head of Customer Success", 80, { fx: 0.15 });
      },
      joining: async () => {
        await a.focus("#p-joining", { pad: 5, fx: 0.2, hold: 300 });
        await a.atPhrase("Daniel enters", 0.5); await a.clear();
        await a.typeDate("#p-joining", "2021-03-15");
      },
      dob: async () => {
        await a.focus("#p-dob", { pad: 5, fx: 0.2, hold: 600 }); await a.clear();
        await a.typeDate("#p-dob", "1988-07-22");
      },
      gender: async () => {
        await a.atPhrase("Daniel chooses", 0.9);
        await a.pickFromList("#p-gender", "Male");
        await a.atPhrase("Non-binary"); await p.locator("#p-gender").evaluate((el) => window.__m01.openList(el)); await sleep(400);
        await a.moveTo('#__dd .o[data-v="Non-binary"]', { fx: 0.3 }); await p.evaluate(() => window.__m01.hoverList("Non-binary")); await sleep(700);
        await a.moveTo('#__dd .o[data-v="Prefer not to say"]', { fx: 0.3 }); await p.evaluate(() => window.__m01.hoverList("Prefer not to say")); await sleep(900);
        await p.evaluate(() => window.__m01.closeList()); await a.moveXY(1500, 600); await sleep(200);
      },
      country: async () => {
        await sleep(300);
        await a.click("#p-country", { fx: 0.3 });
        await p.locator("#p-country").evaluate((el) => window.__m01.openList(el, { max: 40 })); await sleep(600);
        await a.moveTo('#__dd .g >> nth=0', { fx: 0.3 }); await sleep(900);
        await a.atPhrase("with every other country");
        await p.locator("#__dd .g >> nth=1").evaluate((el) => window.__m01.reveal(el, 900));
        await a.moveTo('#__dd .g >> nth=1', { fx: 0.3 }); await sleep(600);
        await p.locator('#__dd .o >> nth=20').evaluate((el) => window.__m01.reveal(el, 1200)); await sleep(500);
        await a.atPhrase("Daniel picks", 0.9);
        const row = '#__dd .o[data-v="United States"] >> nth=0';
        await p.locator(row).evaluate((el) => window.__m01.reveal(el, 1000));
        await a.moveTo(row, { fx: 0.3 }); await p.evaluate(() => window.__m01.hoverList("United States")); await sleep(800);
        await p.mouse.down(); await sleep(80); await p.mouse.up();
        await p.evaluate(() => window.__m01.closeList()); await p.locator("#p-country").selectOption("United States"); await sleep(600);
      },
      manager: async () => {
        const box = `${card("Personal")} div:has(> div.label:text-is("Reporting manager")) > div.rounded-md`;
        await a.focus(box, { pad: 6, fx: 0.15, hold: 400 });
        await a.atPhrase("so it reads Top of hierarchy"); await a.moveTo(box, { fx: 0.08 }); await sleep(1200);
        await a.atPhrase("For everyone else"); await sleep(600);
      },
      locked: async () => {
        await a.clear(); await a.scrollTop(1200);
        await a.focus("main .card >> nth=0", { pad: 8, fx: 0.4, hold: 300 });
        await a.atPhrase("your email address"); await a.focus('main .card >> nth=0 >> div.min-w-0', { pad: 6 });
        await a.atPhrase("and your role"); await a.focus("main .card >> nth=0 >> div:has(> div.label:text-is('Role'))", { pad: 6 });
        await a.atPhrase("from the Users and Access screen"); await a.focus('aside a[href="/w/admin/users"]', { pad: 5, fx: 0.3 });
        await a.atPhrase("Keeping them locked"); await a.clear(); await a.scrollToEl(card("Personal"), 90, 1200);
      },
      save: async () => {
        // (the dropdowns used to blank after a save; fixed in app/w/profile/page.tsx on 2026-12-14)
        await a.click(`${card("Personal")} button:has-text("Save details")`);
        await p.getByText("Profile saved.").waitFor({ timeout: 10000 }); await sleep(300);
        await a.focus(`${card("Personal")} p.text-emerald-700`, { pad: 6, hold: 600 });
        await a.atPhrase("And in the top right corner", 0.8); await a.clear(); await a.scrollTop(1100);
        await a.focus(header + " > div.min-w-0", { pad: 6, fy: 1.9, hold: 2000 }); await a.clear();
      },
    },
    "scene-5": {
      async setup() { await p.reload(); await p.waitForLoadState("networkidle"); await p.evaluate(() => scrollTo(0, 0)); await a.scrollToEl(card("Change password"), 150, 10); await a.moveXY(1300, 520, 10); },
      intro: async () => {
        await sleep(300); await a.focus(card("Change password"), { pad: 8, fx: 0.2, fy: 0.2, hold: 400 });
        await a.atPhrase("Daniel types his current password", 0.6); await a.clear();
        await a.type(`${card("Change password")} input[name=current]`, PASSWORD, 140, { fx: 0.2 });
      },
      rules: async () => {
        await a.focus("#pw-next-rules", { pad: 8, fx: 0.2, hold: 300 });
        await a.clear(); await a.click("#pw-next", { fx: 0.2 });
        await a.highlight("#pw-next-rules", 8);
        for (const ch of NEW_PASSWORD) { await p.keyboard.type(ch); await sleep(ch === "@" ? 700 : 330); }
        await sleep(600);
      },
      submit: async () => {
        await a.clear();
        await a.click(`${card("Change password")} button:has-text("Update password")`);
        await p.getByText("Password updated.").waitFor({ timeout: 10000 }); await sleep(300);
        await a.focus(`${card("Change password")} p.text-emerald-700`, { pad: 6, hold: 1800 }); await a.clear();
      },
      universal: async () => {
        await a.scrollTop(1400);
        await a.atPhrase("a department leader"); await a.focus("aside div.mt-8", { pad: 8, fx: 0.3 });
        await a.atPhrase("Just select the round badge"); await a.focus(badge, { pad: 6, hold: 1800 });
        await sleep(600); await a.clear();
      },
    },
  };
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
  log("Mixing and encoding module-01-my-profile.mp4…");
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
