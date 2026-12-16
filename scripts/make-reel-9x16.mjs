// PilotOpsAI × Retentia vertical teaser reel (9:16, 1080x1920, < 60 s) — "Coming Soon" positioning.
//   0:00–0:07 hook · 0:07–0:14 meet Retentia · 0:14–0:44 live UI sneak peek (3 × 10 s) · 0:44–0:57 Coming Soon CTA
// Pure Node.js: msedge-tts (en-US-AvaNeural) + Playwright recording + ffmpeg-static (generated ambient music bed).
// Prereqs: Retentia running (BASE_URL, default http://localhost:3000), `npx playwright install chromium`,
//          pilotopsai-logo.png (+ optional pilotopsai-logo-white.png) in the project root.
// Usage:   node scripts/make-reel-9x16.mjs        (npm run demo:reel)
// Env:     BASE_URL, DEMO_EMAIL, DEMO_PASSWORD, CHROME_PATH, HEADFUL=1, DEMO_TTS=silent (offline dry run),
//          MUSIC_PATH (use your own royalty-free .mp3 instead of the generated bed), MUSIC_DB (default -16)
import { chromium } from "playwright";
import ffmpegPath from "ffmpeg-static";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as XLSX from "@e965/xlsx";
import { ttsText } from "./demo-narration-v2.mjs";

const ROOT = process.cwd();
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const EMAIL = process.env.DEMO_EMAIL || "superadmin@platform.io";
const PASSWORD = (process.env.DEMO_PASSWORD ?? (() => { throw new Error("Set DEMO_PASSWORD: there are no built-in demo passwords any more"); })());
const SILENT = process.env.DEMO_TTS === "silent";
const VOICE = "en-US-AvaNeural";
const BUILD = path.join(ROOT, ".reel-build");
const OUT = path.join(ROOT, "pilotopsai-retentia-reel-9x16.mp4");
const W = 1080, H = 1920, TOTAL = 57.0;
const MUSIC_DB = Number(process.env.MUSIC_DB || -16);
const C = { navy: "#0F172A", sky: "#0EA5E9", white: "#FFFFFF", surface: "#F8FAFC", hairline: "#E2E8F0", glass: "#1E293B", slate: "#64748B" };

// Voiceover, split at the storyboard's section starts. Spelling is normal; ttsText() applies the phonetic fixes.
const VO = [
  { id: "hook", at: 0.25, text: "Startups burn thousands every year on bloated Customer Success suites with almost zero ROI, while real churn risks hide in spreadsheets until renewal week." },
  { id: "meet", at: 7.0, text: "Coming soon from PilotOpsAI: meet Retentia. Built for Founders, CEOs, and Customer Success leaders," },
  { id: "org", at: 14.3, text: "Retentia mirrors your exact org hierarchy roll up," },
  { id: "excel", at: 24.3, text: "ingests your spreadsheet metrics in seconds," },
  { id: "rules", at: 34.3, text: "and flags at-risk accounts with transparent IF/AND/OR rules, showing the exact score breakdown, so you know immediately where leadership attention belongs." },
  { id: "cta", at: 44.6, text: "Retentia by PilotOpsAI is coming soon. Reach out to sales at pilot ops a i dot co to join early access." },
];

const log = (...a) => console.log(`[reel ${new Date().toISOString().slice(11, 19)}]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function ffmpeg(args) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-y", ...args], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${args.join(" ").slice(0, 400)}\n${r.stderr.slice(-3000)}`);
  return r.stderr;
}
function mediaDuration(file) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-i", file], { encoding: "utf8" });
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr);
  if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3];
  const d = spawnSync(ffmpegPath, ["-hide_banner", "-i", file, "-map", "0:v:0", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const all = [...d.stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)];
  if (!all.length) throw new Error(`Cannot read duration of ${file}`);
  const t = all[all.length - 1];
  return +t[1] * 3600 + +t[2] * 60 + +t[3];
}

// ------------------------------------------------------------------ voice
async function synth(text, file) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const dir = fs.mkdtempSync(path.join(BUILD, "tts-"));
      const { audioFilePath } = await tts.toFile(dir, text, { rate: "+6%" }); // energetic, still clear on phone speakers
      fs.renameSync(audioFilePath, file);
      fs.rmSync(dir, { recursive: true, force: true });
      if (fs.statSync(file).size < 2000) throw new Error("empty audio");
      return;
    } catch (e) {
      log(`TTS attempt ${attempt} failed: ${e.message}`);
      if (attempt === 4) throw new Error(`Could not reach Microsoft Edge TTS. Check internet or run with DEMO_TTS=silent.\n${e.message}`);
      await sleep(1500 * attempt);
    } finally { try { tts.close(); } catch {} }
  }
}
async function buildVoice() {
  fs.mkdirSync(path.join(BUILD, "audio"), { recursive: true });
  let prevEnd = 0;
  for (const seg of VO) {
    const spoken = ttsText(seg.text);
    seg.file = path.join(BUILD, "audio", `${seg.id}.mp3`);
    const stamp = `${SILENT ? "silent" : VOICE}|+6%|${spoken}`;
    const cache = seg.file + ".txt";
    if (!(fs.existsSync(seg.file) && fs.existsSync(cache) && fs.readFileSync(cache, "utf8") === stamp)) {
      if (SILENT) ffmpeg(["-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", ((spoken.split(/\s+/).length / 165) * 60).toFixed(2), "-c:a", "libmp3lame", "-b:a", "48k", seg.file]);
      else { log(`Voicing "${seg.id}"…`); await synth(spoken, seg.file); }
      fs.writeFileSync(cache, stamp);
    }
    seg.dur = mediaDuration(seg.file);
    seg.start = Math.max(seg.at, prevEnd + 0.2);
    prevEnd = seg.start + seg.dur;
  }
  const end = VO[VO.length - 1].start + VO[VO.length - 1].dur;
  log(`Voiceover: ${VO.map((s) => `${s.id} ${s.start.toFixed(1)}–${(s.start + s.dur).toFixed(1)}s`).join(" · ")}`);
  if (end > TOTAL - 1) throw new Error(`Voiceover ends at ${end.toFixed(1)}s, too long for a ${TOTAL}s reel. Shorten a line in VO.`);
}

// ------------------------------------------------------------------ music bed (generated, royalty-free)
function buildMusic() {
  const out = path.join(BUILD, "music.wav");
  if (process.env.MUSIC_PATH) {
    ffmpeg(["-stream_loop", "-1", "-i", path.resolve(process.env.MUSIC_PATH), "-t", String(TOTAL), "-ac", "2", "-ar", "48000", out]);
    return out;
  }
  // Warm pad: Cmaj7 → Am7 → Fmaj7 → G6, 4 s each, crossfaded with complementary sin² windows (no clicks),
  // plus a soft eighth-note pluck arpeggio and a light echo. ~100 BPM feel.
  const chords = [[130.81, 164.81, 196.0, 246.94], [110.0, 130.81, 164.81, 196.0], [87.31, 110.0, 130.81, 164.81], [98.0, 123.47, 146.83, 164.81]];
  const PI = "PI";
  const pad = (detune) => chords.map((ch, i) => {
    const u = `mod(t+16-${4 * i}+2,16)`;
    const win = `if(lt(${u},8),pow(sin(${PI}*${u}/8),2),0)`;
    const tones = ch.map((f, j) => `${j === 0 ? 0.075 : 0.05}*sin(2*${PI}*${(f * detune).toFixed(3)}*t)`).join("+");
    return `${win}*(${tones})`;
  }).join("+");
  const pluckFreq = (() => {
    // chord = floor(mod(t,16)/4), note = mod(floor(t*2),4); one octave up
    let e = "0";
    for (let c = 3; c >= 0; c--) {
      let n = "0";
      for (let k = 3; k >= 0; k--) n = `if(eq(mod(floor(t*2),4),${k}),${(chords[c][k] * 2).toFixed(2)},${n})`;
      e = `if(eq(floor(mod(t,16)/4),${c}),${n},${e})`;
    }
    return e;
  })();
  const pluck = `0.11*exp(-5.5*mod(t,0.5))*sin(2*${PI}*(${pluckFreq})*t)`;
  const bass = `0.06*(0.6+0.4*sin(2*${PI}*t/0.6))*sin(2*${PI}*(${chords.map((ch, i) => `eq(floor(mod(t,16)/4),${i})*${(ch[0] / 2).toFixed(2)}`).join("+")})*t)`;
  const L = `${pad(1.0)}+${pluck}+${bass}`;
  const R = `${pad(1.003)}+${pluck}+${bass}`;
  const expr = path.join(BUILD, "music-filter.txt");
  fs.writeFileSync(expr, `aevalsrc=exprs='${L}|${R}':s=48000:d=${TOTAL},lowpass=f=4200,aecho=0.8:0.6:90|180:0.22|0.12,highpass=f=45[m]`);
  ffmpeg(["-filter_complex_script", expr, "-map", "[m]", "-ac", "2", out]);
  return out;
}

// ------------------------------------------------------------------ data + brand
function reelUploadFile() {
  const f = path.join(ROOT, "demo-accounts-reel-upload.xlsx");
  const day = (n) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + n); return d; };
  const rows = [
    ["Account Name", "Account Owner", "Business Unit", "Renewal Date", "ARR", "Product Adoption", "Client Attrition Risk", "Executive Sponsor Sentiment", "Days to Renewal", "Open Escalations"],
    ["Kestrel Analytics", "jordan.lee@northstar.demo", "Enterprise", day(52), 340000, 0.31, 0.19, "Concerned", 52, 2],
    ["Polaris Dental Group", "sofia.martinez@northstar.demo", "Mid-Market", day(140), 88000, 0.74, 0.05, "Champion", 140, 0],
    ["Redwood Fintech", "jordan.lee@northstar.demo", "Enterprise", day(95), 205000, 0.48, 0.13, "Neutral", 95, 1],
    ["Lumen Logistics", "sofia.martinez@northstar.demo", "Mid-Market", day(33), 61000, 0.44, 0.16, "Detractor", 33, 1],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows, { cellDates: true });
  for (let r = 2; r <= rows.length; r++) { ws[`D${r}`].z = "yyyy-mm-dd"; ws[`E${r}`].z = "$#,##0"; ws[`F${r}`].z = "0%"; ws[`G${r}`].z = "0%"; }
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Accounts");
  fs.writeFileSync(f, XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
  return f;
}
function findLogo(envKey, names) {
  if (process.env[envKey]) return path.resolve(process.env[envKey]);
  for (const n of names) { const f = path.join(ROOT, n); if (fs.existsSync(f)) return f; }
  return null;
}
const dataUrl = (f) => `data:${f.endsWith(".svg") ? "image/svg+xml" : "image/png"};base64,${fs.readFileSync(f).toString("base64")}`;
async function brand(page) {
  const main = findLogo("LOGO_PATH", ["pilotopsai-logo.png", "pilotopsai-logo.svg"]);
  if (!main) throw new Error("pilotopsai-logo.png not found in the project root (or set LOGO_PATH).");
  const white = findLogo("LOGO_WHITE_PATH", ["pilotopsai-logo-white.png", "pilotopsai-logo-white.svg"]);
  const sample = (src) => page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight); const x = c.getContext("2d"); x.drawImage(img, 0, 0);
    const { data, width, height } = x.getImageData(0, 0, c.width, c.height);
    const counts = new Map(); let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a > 16) { const px = p % width, py = (p / width) | 0; minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); }
      if (a < 250 || 0.2126 * r + 0.7152 * g + 0.0722 * b > 70 || b < r) continue;
      const k = (r << 16) | (g << 8) | b; counts.set(k, (counts.get(k) || 0) + 1);
    }
    let best = null, n = 0; for (const [k, v] of counts) if (v > n) { best = k; n = v; }
    const cc = document.createElement("canvas"); cc.width = maxX - minX + 1; cc.height = maxY - minY + 1;
    cc.getContext("2d").drawImage(img, minX, minY, cc.width, cc.height, 0, 0, cc.width, cc.height);
    return { navy: best == null ? null : "#" + best.toString(16).padStart(6, "0").toUpperCase(), cropped: cc.toDataURL("image/png") };
  }, src);
  const a = await sample(dataUrl(main));
  const b = white ? await sample(dataUrl(white)) : null;
  const navy = a.navy || C.navy;
  log(`Brand: navy ${navy}${a.navy ? " (sampled from logo)" : " (default)"}`);
  return { navy, onLight: a.cropped, onDark: b ? b.cropped : null };
}

// ------------------------------------------------------------------ stage (1080x1920)
function stageHtml(b) {
  const n = b.navy;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${W}px;height:${H}px;overflow:hidden;background:${n};font-family:"Segoe UI",Inter,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
  .scene{position:absolute;inset:0;opacity:0;transition:opacity .6s ease}
  .scene.on{opacity:1}
  .bgNavy{background:radial-gradient(900px 900px at 80% 8%,#16285a 0%,${n} 62%)}
  .bgLight{background:linear-gradient(180deg,${C.surface} 0%,#EAF6FD 100%)}
  /* persistent brand header — top safe zone 64px */
  #badge{position:absolute;top:64px;left:50%;transform:translateX(-50%);z-index:50;display:flex;align-items:center;height:76px;padding:0 30px;border-radius:999px;background:#fff;border:3px solid ${C.sky};box-shadow:0 10px 30px -12px rgba(2,6,23,.45)}
  #badge img{height:42px;display:block}
  .k{opacity:0;transform:translateY(46px) scale(.98);transition:opacity .55s cubic-bezier(.2,.8,.2,1),transform .55s cubic-bezier(.2,.8,.2,1)}
  .k.go{opacity:1;transform:none}
  .wrap{position:absolute;left:80px;right:80px;top:250px;bottom:180px;display:flex;flex-direction:column;justify-content:center}
  .bar{width:150px;height:14px;border-radius:8px;background:${C.sky};margin-bottom:46px;transform-origin:left;transform:scaleX(0);transition:transform .7s cubic-bezier(.2,.8,.2,1)}
  .bar.go{transform:scaleX(1)}
  .h{color:#fff;font-weight:850;letter-spacing:-2px;line-height:1.02}
  .h1{font-size:96px}
  .big{font-size:190px;color:${C.sky};letter-spacing:-6px;line-height:1}
  .h2{font-size:74px;color:#fff}
  .sub{margin-top:30px;font-size:40px;line-height:1.35;color:#94A3B8;font-weight:500}
  .chip{display:inline-flex;align-items:center;gap:16px;margin-top:64px;height:84px;padding:0 38px;border-radius:999px;background:rgba(14,165,233,.14);border:3px solid ${C.sky};color:#fff;font-size:36px;font-weight:700;align-self:flex-start}
  .chip i{width:16px;height:16px;border-radius:50%;background:${C.sky};box-shadow:0 0 0 8px rgba(14,165,233,.25)}
  .pills{margin-top:70px;display:flex;flex-direction:column;gap:28px}
  .pill{display:flex;align-items:center;gap:26px;height:124px;padding:0 40px;border-radius:30px;background:${C.glass};border:2px solid rgba(148,163,184,.2);color:#fff;font-size:46px;font-weight:750;transform:translateX(-120px)}
  .pill.go{transform:none}
  .pill b{width:64px;height:64px;border-radius:18px;background:${C.sky};display:flex;align-items:center;justify-content:center;font-size:34px}
  .soon{color:${C.sky};font-size:34px;font-weight:800;letter-spacing:6px;text-transform:uppercase;margin-bottom:26px}
  /* live UI showcase */
  #cap{position:absolute;top:196px;left:60px;right:60px;z-index:40;display:flex;align-items:center;gap:22px;height:96px;padding:0 34px;border-radius:26px;background:${n};color:#fff;font-size:40px;font-weight:800;box-shadow:0 18px 40px -20px rgba(2,6,23,.6);opacity:0;transform:translateY(-20px);transition:all .45s ease}
  #cap.on{opacity:1;transform:none}
  #cap .n{flex:none;height:60px;padding:0 20px;border-radius:16px;background:${C.sky};display:flex;align-items:center;font-size:30px}
  #phone{position:absolute;top:320px;left:40px;right:40px;bottom:200px;border-radius:44px;background:#fff;border:3px solid ${C.hairline};box-shadow:0 40px 90px -40px rgba(2,6,23,.55),0 0 0 10px rgba(14,165,233,.10);overflow:hidden}
  #cam{position:absolute;left:0;top:0;width:820px;height:3200px;transform-origin:0 0;transition:transform 1.4s cubic-bezier(.45,.05,.2,1)}
  #app{width:820px;height:3200px;border:0;display:block;background:#fff;transition:opacity .35s ease}
  #focus{position:absolute;pointer-events:none;border:4px solid ${C.sky};border-radius:18px;box-shadow:0 0 0 9999px rgba(15,23,42,.0);opacity:0;transition:all .6s ease}
  /* CTA */
  .logoXL{height:110px;align-self:center}
  .ctaTag{align-self:center;margin-top:28px;display:inline-flex;height:66px;padding:0 30px;border-radius:999px;border:3px solid ${C.sky};color:${C.sky};font-size:32px;font-weight:800;align-items:center;letter-spacing:1px}
  .ctaH{margin-top:70px;text-align:center;font-size:88px}
  .ctaSub{text-align:center}
  .ctaBox{margin-top:80px;align-self:stretch;border-radius:34px;background:${C.glass};border:3px solid ${C.sky};padding:44px 40px;display:flex;flex-direction:column;align-items:center;gap:26px}
  .ctaBox span{color:#E2E8F0;font-size:38px;font-weight:600}
  .ctaPill{height:104px;padding:0 46px;border-radius:999px;background:${C.sky};color:#fff;font-size:48px;font-weight:850;display:flex;align-items:center;gap:18px;box-shadow:0 20px 50px -18px rgba(14,165,233,.8)}
  </style></head><body>
  <div id="badge"><img src="${b.onLight}" alt="PilotOpsAI"></div>

  <section class="scene bgNavy" id="hook"><div class="wrap">
    <div class="bar" data-k="0"></div>
    <div class="h h1 k" data-k="0.25">Startups burn</div>
    <div class="h big k" data-k="0.9">$50K+/yr</div>
    <div class="h h1 k" data-k="1.6">on bloated Customer Success tools.</div>
    <div class="chip k" data-k="3.2"><i></i>Coming Soon from PilotOpsAI</div>
  </div></section>

  <section class="scene bgNavy" id="meet"><div class="wrap">
    <div class="soon k" data-k="0.1">Coming soon</div>
    <div class="h h1 k" data-k="0.3">Meet <span style="color:${C.sky}">Retentia</span></div>
    <div class="sub k" data-k="0.8">Precision Customer Health early-warning for Founders &amp; CS Leaders.</div>
    <div class="pills">
      <div class="pill k" data-k="2.0"><b>1</b>Org-Aware Visibility</div>
      <div class="pill k" data-k="2.6"><b>2</b>Zero-Bloat KPIs</div>
      <div class="pill k" data-k="3.2"><b>3</b>Instant Excel Sync</div>
    </div>
  </div></section>

  <section class="scene bgLight" id="live">
    <div id="cap"><span class="n" id="capN">01</span><span id="capT"></span></div>
    <div id="phone"><div id="cam"><iframe id="app" src="about:blank"></iframe><div id="focus"></div></div></div>
  </section>

  <section class="scene bgNavy" id="cta"><div class="wrap" style="top:240px">
    ${b.onDark ? `<img class="logoXL k" data-k="0.1" src="${b.onDark}" alt="PilotOpsAI">` : ""}
    <div class="ctaTag k" data-k="0.4">Retentia · Coming Soon</div>
    <div class="h ctaH k" data-k="0.8">Spot Churn Early. Protect Net Revenue. Lead With Clarity.</div>
    <div class="sub ctaSub k" data-k="1.6">Early Access Opening Soon</div>
    <div class="ctaBox k" data-k="2.4"><span>Request Early Access:</span><div class="ctaPill">→ sales@pilotopsai.co</div></div>
  </div></section>
  <script>
    window.reel = {
      scene(id) {
        document.querySelectorAll(".scene").forEach((s) => s.classList.toggle("on", s.id === id));
        const s = document.getElementById(id);
        s.querySelectorAll("[data-k]").forEach((el) => setTimeout(() => el.classList.add("go"), Number(el.dataset.k) * 1000));
      },
      caption(n, text) { const c = document.getElementById("cap"); c.classList.remove("on"); setTimeout(() => { document.getElementById("capN").textContent = n; const t = document.getElementById("capT"); t.textContent = text; t.style.whiteSpace = "nowrap"; let fs = 40; c.style.fontSize = fs + "px"; while (c.scrollWidth > c.clientWidth && fs > 26) { fs -= 1; c.style.fontSize = fs + "px"; } c.classList.add("on"); }, 250); },
      fadeApp(v) { document.getElementById("app").style.opacity = v; },
      // show app rect (x,y,w) at the phone's width; ms = transition time
      camera(x, y, w, ms = 1400) {
        const ph = document.getElementById("phone"); const s = ph.clientWidth / w;
        const cam = document.getElementById("cam"); cam.style.transitionDuration = ms + "ms";
        cam.style.transform = "translate(" + (-x * s) + "px," + (-y * s) + "px) scale(" + s + ")";
      },
      focus(r) { const f = document.getElementById("focus"); if (!r) { f.style.opacity = 0; return; } Object.assign(f.style, { left: (r.x - 10) + "px", top: (r.y - 10) + "px", width: (r.w + 20) + "px", height: (r.h + 20) + "px", opacity: 1 }); },
    };
  </script></body></html>`;
}

// ------------------------------------------------------------------ record
async function setupData(browser) {
  // Unrecorded context: sign in, inspect Northstar Cloud, import the base 8 accounts so the roll-up and Vertex exist.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const p = await ctx.newPage();
  await p.goto(BASE + "/login");
  await p.fill("#email", EMAIL); await p.fill("#password", PASSWORD); await p.click("button[type=submit]");
  await p.waitForURL("**/platform");
  await p.click("a:has-text('Northstar Cloud')"); await p.waitForLoadState("networkidle");
  await p.click("button:has-text('Inspect workspace')"); await p.waitForURL(/\/w$/);
  await p.goto(BASE + "/w/admin/import");
  await p.setInputFiles("input[type=file]", path.join(ROOT, "demo-accounts-upload.xlsx"));
  await p.waitForSelector("text=8 data row(s)");
  await p.click("button:has-text('Import 8 row(s)')"); await p.waitForSelector("text=Import complete", { timeout: 30000 });
  await p.goto(BASE + "/w/accounts");
  const vertex = await p.locator("a:has-text('Vertex Freight Systems')").first().getAttribute("href");
  await p.goto(BASE + "/w/admin/users");
  const daniel = await p.locator("a:has-text('Daniel Brooks')").first().getAttribute("href");
  const state = await ctx.storageState();
  await ctx.close();
  return { state, vertex, daniel };
}

async function record(browser, b, data, upload) {
  const vidDir = path.join(BUILD, "video");
  fs.rmSync(vidDir, { recursive: true, force: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, storageState: data.state, recordVideo: { dir: vidDir, size: { width: W, height: H } } });
  const page = await ctx.newPage();
  const tPage = Date.now();
  // same-origin stage so the live app can be framed and driven
  const stage = stageHtml(b);
  await page.route(BASE + "/__reel_stage__", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: stage }));
  await page.goto(BASE + "/__reel_stage__", { waitUntil: "load" });
  await page.waitForFunction(() => !!window.reel);
  await page.evaluate(() => window.reel.scene("hook"));
  const t0 = Date.now();
  const trim = (t0 - tPage) / 1000;
  const at = async (sec) => { const ms = t0 + sec * 1000 - Date.now(); if (ms > 0) await sleep(ms); };
  const frame = () => page.frameLocator("#app");
  const appFrame = () => page.frames().find((f) => f.parentFrame() === page.mainFrame());
  const loadApp = async (url) => {
    await page.evaluate(() => window.reel.fadeApp(0));
    await sleep(300);
    const nav = page.waitForEvent("framenavigated", { predicate: (f) => f.parentFrame() === page.mainFrame() && f.url().includes(url.split("?")[0]) });
    await page.evaluate((u) => { document.getElementById("app").src = u; }, BASE + url);
    await nav; const f = appFrame(); await f.waitForLoadState("networkidle").catch(() => {});
    await f.addStyleTag({ content: ".sticky.top-0.z-50{display:none!important} nextjs-portal{display:none!important} ::-webkit-scrollbar{display:none}" });
    await sleep(150);
    await page.evaluate(() => window.reel.fadeApp(1));
    return f;
  };
  const rect = async (f, sel) => f.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const cam = (x, y, w, ms) => page.evaluate(([x, y, w, ms]) => window.reel.camera(x, y, w, ms), [x, y, w, ms]);
  const focus = (r) => page.evaluate((r) => window.reel.focus(r), r);

  // visuals follow the real voiceover: if the hook line runs long, the intro beats slide later
  const vo = Object.fromEntries(VO.map((v) => [v.id, v]));
  const M = Math.max(7.0, vo.meet.start - 0.2);
  const O = Math.max(14.0, vo.org.start - 0.3);
  const ot = (t) => O + (t - 14.0) * (24.0 - O) / 10.0;
  log("0:00 hook");
  await at(M); log(`${M.toFixed(1)}s meet`); await page.evaluate(() => window.reel.scene("meet"));

  // pre-load beat 1 while the intro plays (iframe is inside the hidden live scene)
  await at(Math.max(M + 1.5, O - 2.5));
  let f = await loadApp("/w/admin/users");
  let r = await rect(f, "h2:has-text('Reporting hierarchy')");
  await cam(0, r.y - 30, 820, 10);

  await at(O); log(`${O.toFixed(1)}s org roll-up`);
  await page.evaluate(() => { window.reel.scene("live"); window.reel.caption("01", "Org Hierarchy Roll-Up"); });
  const tree = await rect(f, ".card:has(h2:has-text('Reporting hierarchy'))");
  await cam(tree.x - 10, tree.y - 24, 560, 10);
  await at(ot(15.2)); await cam(tree.x - 10, tree.y - 24, 520, 1600); await focus({ x: tree.x + 4, y: tree.y + 58, w: 490, h: Math.min(tree.h - 62, 240) });
  await at(ot(18.6)); await focus(null);
  f = await loadApp(data.daniel);
  r = await rect(f, "h1");
  await cam(0, r.y - 60, 820, 10);
  await at(ot(19.4)); await cam(r.x - 14, r.y - 40, 600, 1500);
  const sub = await rect(f, "h1 + p");
  await at(ot(20.8)); await focus({ x: sub.x, y: r.y - 6, w: Math.min(sub.w, 570), h: sub.y + sub.h - r.y + 6 });
  await at(Math.max(ot(23.3), 23.3)); await focus(null);

  log("0:24 Excel ingestion");
  await at(24.0);
  await page.evaluate(() => window.reel.caption("02", "1-Click Excel / CSV Ingestion"));
  f = await loadApp("/w/admin/import");
  await f.setInputFiles("input[type=file]", upload);
  await f.waitForSelector("text=4 data row(s)");
  const map = await rect(f, "h2:has-text('2 · Map columns')");
  await cam(0, map.y - 300, 820, 10);
  await at(25.0); await cam(map.x - 14, map.y - 20, 640, 1500);
  const table = await rect(f, ".card:has(h2:has-text('2 · Map columns')) table");
  const sel = await rect(f, ".card:has(h2:has-text('2 · Map columns')) table select");
  const sx = Math.max(0, sel.x + sel.w + 16 - 640);
  await at(26.6); await cam(sx, table.y + 10, 640, 1600); // sample values → "Maps to" dropdowns
  await at(28.6); await cam(sx, table.y + 260, 640, 1800);
  await at(30.8);
  const imp = await rect(f, "h2:has-text('3 · Import')");
  await cam(imp.x - 14, imp.y - 40, 640, 1000);
  await at(31.6); await f.locator("button:has-text('Import 4 row(s)')").evaluate((el) => el.click());
  await f.waitForSelector("text=Import complete", { timeout: 20000 });
  const done = await rect(f, "text=Import complete");
  await focus({ x: done.x - 8, y: done.y - 8, w: Math.min(done.w + 16, 610), h: done.h + 16 });
  await at(33.6); await focus(null);

  log("0:34 rules & explainability");
  await at(34.0);
  await page.evaluate(() => window.reel.caption("03", "IF / AND / OR Risk Rules & Explainability"));
  f = await loadApp(data.vertex);
  const card = await rect(f, ".card:has(h2:has-text('Health score explained'))");
  const cw = Math.min(card.w + 28, 700);
  await cam(card.x - 14, card.y - 70, 820, 10);
  await at(35.0); await cam(card.x - 14, card.y - 16, cw, 1400);
  const lines = f.locator(".card:has(h2:has-text('Health score explained')) div.border-b");
  const n = await lines.count();
  const step = 6.2 / Math.max(1, n);
  for (let i = 0; i < n; i++) {
    const lr = await lines.nth(i).evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    await at(36.0 + i * step);
    await focus({ x: lr.x - 6, y: lr.y, w: lr.w + 12, h: lr.h });
    if (i === 3) await cam(card.x - 14, card.y + 140, cw, 1400);
  }
  const fin = await rect(f, ".card:has(h2:has-text('Health score explained')) div.font-semibold:has-text('Final score')");
  await at(42.4); await focus({ x: fin.x - 6, y: fin.y - 4, w: fin.w + 12, h: fin.h + 30 });

  await at(44.0); log("0:44 Coming Soon CTA");
  await focus(null);
  await page.evaluate(() => window.reel.scene("cta"));
  await at(TOTAL + 0.3);
  const total = (Date.now() - t0) / 1000;
  const video = page.video();
  await ctx.close();
  return { webm: await video.path(), trim, total };
}

// ------------------------------------------------------------------ mux
function mux(rec, music) {
  const vfull = mediaDuration(rec.webm);
  const lead = Math.max(0, vfull - (rec.trim + rec.total));
  const cut = lead + rec.trim;
  log(`Recorded ${vfull.toFixed(1)}s, cutting ${cut.toFixed(2)}s lead-in`);
  const voice = path.join(BUILD, "voice.wav");
  const parts = VO.map((s, i) => `[${i}:a]aresample=48000,adelay=${Math.round(s.start * 1000)}:all=1[v${i}]`);
  parts.push(`${VO.map((_, i) => `[v${i}]`).join("")}amix=inputs=${VO.length}:normalize=0:dropout_transition=0,apad,atrim=0:${TOTAL}[out]`);
  fs.writeFileSync(path.join(BUILD, "voice-filter.txt"), parts.join(";\n"));
  ffmpeg([...VO.flatMap((s) => ["-i", s.file]), "-filter_complex_script", path.join(BUILD, "voice-filter.txt"), "-map", "[out]", "-ac", "2", "-ar", "48000", voice]);
  log(`Encoding 1080x1920 reel (music bed at ${MUSIC_DB} dB under the voice)…`);
  const fc = [
    `[0:v]scale=${W}:${H}:flags=lanczos,setsar=1,fps=30,format=yuv420p[v]`,
    `[2:a]volume=${MUSIC_DB}dB,afade=t=in:st=0:d=1.5,afade=t=out:st=${(TOTAL - 1.5).toFixed(2)}:d=1.5[m]`,
    `[1:a]volume=1.0[vo]`,
    `[vo][m]amix=inputs=2:normalize=0:dropout_transition=0,alimiter=limit=0.95[a]`,
  ].join(";");
  ffmpeg(["-ss", cut.toFixed(3), "-i", rec.webm, "-i", voice, "-i", music, "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-t", TOTAL.toFixed(3), OUT]);
}

function verify() {
  const info = spawnSync(ffmpegPath, ["-hide_banner", "-i", OUT], { encoding: "utf8" }).stderr;
  const dur = mediaDuration(OUT);
  log(`Output: ${OUT}`);
  log(`  duration ${dur.toFixed(2)}s ${dur < 60 && dur >= 56 ? "✓ under 60s (Shorts/Reels)" : "✗ check duration"}`);
  log(`  video: ${/Video: ([^\n]+)/.exec(info)?.[1]}`);
  log(`  audio: ${/Audio: ([^\n]+)/.exec(info)?.[1]}`);
  log(`  safe zones: brand badge top=64px; captions start 196px; content ends ≥180px above the bottom edge`);
  log(`  voice: ${VO.map((s) => `${s.id}@${s.start.toFixed(1)}s`).join(", ")}`);
}

(async () => {
  fs.mkdirSync(BUILD, { recursive: true });
  const ping = await fetch(BASE + "/login").catch(() => null);
  if (!ping || !ping.ok) throw new Error(`Retentia is not reachable at ${BASE}. Start it first (npm run build && npm start).`);
  log("Seeding demo tenant…");
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "seed-demo.mjs")], { stdio: "inherit", cwd: ROOT });
  const upload = reelUploadFile();
  await buildVoice();
  const music = buildMusic();
  const browser = await chromium.launch({ headless: process.env.HEADFUL !== "1", executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox", "--hide-scrollbars"] });
  let rec;
  try {
    const bp = await browser.newPage();
    const b = await brand(bp); await bp.close();
    const data = await setupData(browser);
    rec = await record(browser, b, data, upload);
  } finally { await browser.close(); }
  mux(rec, music);
  verify();
})().catch((e) => { console.error(e); process.exit(1); });
