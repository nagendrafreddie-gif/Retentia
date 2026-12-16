// Retentia walkthrough video, Module 5: Import Excel / CSV.
// Same pipeline, voice, cards and music mix as Modules 1, 1B, 2 and 4 (docs/videos/module-04-digest-action-report/build-module-04.mjs):
//
//   1. voices every narration beat (narration.mjs) with Microsoft Edge neural TTS (en-US-JennyNeural, -9% rate)
//   2. drives the running app with Playwright (1920x1080) and captures each scene losslessly-ish via the
//      Chrome DevTools screencast (JPEG q95 frames + real timestamps) -> scenes/scene-N.mp4 (with its own voice)
//   3. renders the 4 s section cards and the outro on Retentia's slate/indigo palette -> cards/*.mp4
//   4. joins everything with 0.6 s cross-dissolves, lays the voice on its cue times, loops the background
//      music and rides its volume (ducked under the voice, swelled on cards and the outro)
//   5. writes module-05-import-excel-csv.mp4 (1920x1080, 30 fps, H.264 High + AAC 48 kHz) and qa/ checks,
//      plus the real import template downloaded on camera (qa/)
//
// The walkthrough IMPORTS sample-data/acme-historical-accounts-import.csv, so it changes the scratch database:
// make a fresh scratch copy before every recording run (the import must start from the untouched state).
//   node docs/videos/module-05-import-excel-csv/prepare-scratch-db.cjs <scratch>/data/retentia.db
//   $env:RETENTIA_DB_PATH="<scratch>/data/retentia.db"; node node_modules/next/dist/bin/next start -p 3200
//   $env:BASE_URL="http://localhost:3200"; node docs/videos/module-05-import-excel-csv/build-module-05.mjs
//
// Env: BASE_URL (required, must not be :3000), ADMIN_EMAIL, DEMO_PASSWORD, VOICE, RATE,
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
const CSV_FILE = path.join(HERE, "sample-data", "acme-historical-accounts-import.csv");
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
const OUT = path.join(HERE, "module-05-import-excel-csv.mp4");
for (const d of Object.values(DIR)) fs.mkdirSync(d, { recursive: true });

const log = (...a) => console.log(`[m05 ${new Date().toISOString().slice(11, 19)}]`, ...a);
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
  if (window.__m05) return;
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
    /* drawn stand-in for the browser's download bubble (browser chrome never reaches a page recording);
       the file name and size are those of the real file the server sent for this click */
    #__dl{position:fixed;top:62px;right:24px;width:440px;z-index:2147483625;background:#fff;color:#1F2937;border:1px solid #E2E8F0;border-radius:12px;
      box-shadow:0 14px 40px rgba(15,23,42,.18);font:14px/1.35 ui-sans-serif,system-ui,"Segoe UI",sans-serif;padding:16px 18px;
      opacity:0;transform:translateY(-8px);transition:opacity .35s ease,transform .35s ease;pointer-events:none}
    #__dl.on{opacity:1;transform:none}
    #__dl .hd{font-weight:600;font-size:15px;margin-bottom:12px;color:#0F172A}
    #__dl .row{display:flex;gap:12px;align-items:center}
    #__dl .ic{width:40px;height:40px;border-radius:8px;background:#E7F5EC;color:#15803D;display:flex;align-items:center;justify-content:center;font:700 11px ui-sans-serif,system-ui,sans-serif;flex:none}
    #__dl .fn{font-weight:500;word-break:break-all}
    #__dl .st{color:#64748B;font-size:12.5px;margin-top:2px}
    /* drawn stand-in for opening the sample file in a spreadsheet viewer: the cells are the real file's contents */
    #__sheetbg{position:fixed;inset:0;z-index:2147483600;background:rgba(15,23,42,.38);opacity:0;transition:opacity .45s ease;pointer-events:none}
    #__sheetbg.on{opacity:1}
    #__sheet{position:fixed;left:64px;right:64px;top:70px;bottom:56px;z-index:2147483610;background:#fff;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;
      box-shadow:0 30px 80px rgba(15,23,42,.35);font:14px/1.3 "Segoe UI",ui-sans-serif,system-ui,sans-serif;color:#0F172A;opacity:0;transform:translateY(16px) scale(.985);transition:opacity .45s ease,transform .45s ease}
    #__sheet.on{opacity:1;transform:none}
    #__sheet .tb{display:flex;align-items:center;gap:12px;padding:12px 18px;background:#F1F5F9;border-bottom:1px solid #E2E8F0}
    #__sheet .ic{width:30px;height:30px;border-radius:6px;background:#E7F5EC;color:#15803D;display:flex;align-items:center;justify-content:center;font:700 10px ui-sans-serif,system-ui,sans-serif}
    #__sheet .fn{font-weight:600;font-size:15px}
    #__sheet .meta{margin-left:auto;color:#64748B;font-size:13px}
    #__sheet .sc{position:relative;flex:1;overflow:auto;scrollbar-width:none}
    #__sheet table{border-collapse:separate;border-spacing:0;font-size:14px}
    #__sheet th,#__sheet td{border-right:1px solid #E2E8F0;border-bottom:1px solid #E2E8F0;padding:9px 14px;white-space:nowrap;text-align:left;background:#fff}
    #__sheet thead th{position:sticky;top:0;z-index:2;background:#F8FAFC;font-weight:600;color:#334155}
    #__sheet th:first-child,#__sheet td:first-child{position:sticky;left:0;z-index:1;box-sizing:border-box;width:57px;min-width:57px;max-width:57px;text-align:center;color:#94A3B8;background:#F8FAFC;font-size:12px;padding:9px 6px}
    #__sheet td:nth-child(2),#__sheet th:nth-child(2){position:sticky;left:56px;margin-left:-1px;z-index:1;font-weight:500;box-shadow:2px 0 0 #E2E8F0}
    #__sheet thead th:first-child,#__sheet thead th:nth-child(2){z-index:3}
    #__sheet td.n{text-align:right;font-variant-numeric:tabular-nums}
    /* drawn stand-in for the operating system's Open dialog (native file pickers never reach a page recording) */
    #__fd{position:fixed;left:50%;top:50%;width:900px;height:560px;margin:-280px 0 0 -450px;z-index:2147483620;background:#fff;border:1px solid #CBD5E1;border-radius:10px;overflow:hidden;
      box-shadow:0 30px 80px rgba(15,23,42,.35);font:14px/1.3 "Segoe UI",ui-sans-serif,system-ui,sans-serif;color:#1F2937;display:flex;flex-direction:column;opacity:0;transform:scale(.98);transition:opacity .3s ease,transform .3s ease}
    #__fd.on{opacity:1;transform:none}
    #__fd .ttl{padding:10px 16px;font-size:13px;background:#F8FAFC;border-bottom:1px solid #E2E8F0}
    #__fd .path{margin:12px 16px;padding:8px 12px;border:1px solid #E2E8F0;border-radius:6px;color:#334155;font-size:13.5px}
    #__fd .body{flex:1;display:flex;border-top:1px solid #F1F5F9}
    #__fd .side{width:190px;padding:10px 0;border-right:1px solid #F1F5F9;color:#475569;font-size:13.5px}
    #__fd .side div{padding:7px 18px}#__fd .side .cur{background:#EEF2FF;color:#3730A3}
    #__fd .list{flex:1;padding:6px 10px}
    #__fd .hd,#__fd .row{display:grid;grid-template-columns:1fr 170px 130px 80px;gap:8px;padding:8px 10px;font-size:13.5px}
    #__fd .hd{color:#64748B;font-size:12.5px;border-bottom:1px solid #F1F5F9}
    #__fd .row{border-radius:6px;transition:background .2s}#__fd .row.sel{background:#E0E7FF}
    #__fd .row .nm{display:flex;align-items:center;gap:8px;font-weight:500}
    #__fd .row .nm i{width:20px;height:20px;border-radius:4px;background:#E7F5EC;color:#15803D;font:700 7px/20px ui-sans-serif,system-ui,sans-serif;text-align:center;font-style:normal}
    #__fd .foot{display:flex;align-items:center;gap:10px;padding:14px 16px;border-top:1px solid #E2E8F0;background:#F8FAFC;font-size:13.5px}
    #__fd .foot .in{flex:1;border:1px solid #CBD5E1;border-radius:6px;background:#fff;padding:7px 10px;min-height:34px}
    #__fd .foot .flt{width:250px;border:1px solid #CBD5E1;border-radius:6px;background:#fff;padding:7px 10px;color:#475569}
    #__fd .btn{padding:7px 20px;border-radius:6px;border:1px solid #CBD5E1;background:#fff}
    #__fd .btn.open{background:#4F46E5;border-color:#4F46E5;color:#fff;font-weight:600}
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
  window.__m05 = {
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
    downloaded(file, size) {
      let d = document.getElementById("__dl");
      if (!d) { d = document.createElement("div"); d.id = "__dl"; document.documentElement.appendChild(d); }
      d.innerHTML = '<div class="hd">Recent download</div><div class="row"><div class="ic">XLSX</div><div><div class="fn"></div><div class="st"></div></div></div>';
      d.querySelector(".fn").textContent = file; d.querySelector(".st").textContent = size + " · Done";
      requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
    },
    undownloaded() { document.getElementById("__dl")?.classList.remove("on"); },
    /** the sample file opened in a plain spreadsheet viewer (rows = the real CSV, parsed as written) */
    sheet(name, csv) {
      const parse = (line) => { const out = []; let cur = "", q = false;
        for (let i = 0; i < line.length; i++) { const ch = line[i];
          if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
          else if (ch === '"') q = true; else if (ch === ",") { out.push(cur); cur = ""; } else cur += ch; }
        out.push(cur); return out; };
      const rows = csv.trim().split(/\\r?\\n/).map(parse);
      const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      const bg = document.createElement("div"); bg.id = "__sheetbg";
      const w = document.createElement("div"); w.id = "__sheet";
      w.innerHTML = '<div class="tb"><div class="ic">CSV</div><div class="fn">' + esc(name) + '</div><div class="meta">' + (rows.length - 1) + ' rows · ' + rows[0].length + ' columns</div></div>' +
        '<div class="sc"><table><thead><tr><th></th>' + rows[0].map((h) => '<th>' + esc(h) + '</th>').join("") + '</tr></thead><tbody>' +
        rows.slice(1).map((r, i) => '<tr><td>' + (i + 2) + '</td>' + r.map((c) => '<td' + (/^-?[\\d.]+$/.test(c) ? ' class="n"' : '') + '>' + esc(c) + '</td>').join("") + '</tr>').join("") + '</tbody></table></div>';
      document.documentElement.append(bg, w);
      // pin the Account Name column exactly against the row-number column, whatever width the table gave it
      const w1 = w.querySelector("thead th").getBoundingClientRect().width;
      w.querySelectorAll("tr > :nth-child(2)").forEach((c) => (c.style.left = w1 - 1 + "px"));
      requestAnimationFrame(() => requestAnimationFrame(() => { bg.classList.add("on"); w.classList.add("on"); }));
    },
    unsheet() { for (const id of ["__sheet", "__sheetbg"]) { const e = document.getElementById(id); if (e) { e.classList.remove("on"); setTimeout(() => e.remove(), 500); } } },
    /** frame columns a..b of the sheet (0 = first data column), drawn inside the scroller so it scrolls along */
    sheetCols(a, b) {
      const sc = document.querySelector("#__sheet .sc"), ths = sc.querySelectorAll("thead th"), tb = sc.querySelector("table");
      const s = sc.getBoundingClientRect(), A = ths[a + 1].getBoundingClientRect(), B = ths[b + 1].getBoundingClientRect();
      const d = document.createElement("div"); d.className = "__hl";
      Object.assign(d.style, { left: A.left - s.left + sc.scrollLeft + 3 + "px", top: "3px", width: B.right - A.left - 6 + "px", height: tb.offsetHeight - 6 + "px", zIndex: 5 });
      sc.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
    },
    sheetScroll(x, ms) {
      return new Promise((res) => {
        const sc = document.querySelector("#__sheet .sc"), x0 = sc.scrollLeft, t0 = performance.now();
        const max = sc.scrollWidth - sc.clientWidth; x = Math.max(0, Math.min(max, x));
        const step = (t) => { const k = Math.min(1, (t - t0) / ms); sc.scrollLeft = x0 + (x - x0) * ease(k); k < 1 ? requestAnimationFrame(step) : res(); };
        requestAnimationFrame(step);
      });
    },
    /** the operating system's Open dialog, drawn (the real file is then handed to the page's file input) */
    fileDialog(name, size, date) {
      const d = document.createElement("div"); d.id = "__fd";
      d.innerHTML = '<div class="ttl">Open</div><div class="path">This PC  ›  Documents  ›  Acme Cloud Corp  ›  sample-data</div>' +
        '<div class="body"><div class="side"><div>Desktop</div><div>Downloads</div><div class="cur">Documents</div><div>Pictures</div><div>This PC</div></div>' +
        '<div class="list"><div class="hd"><div>Name</div><div>Date modified</div><div>Type</div><div>Size</div></div>' +
        '<div class="row"><div class="nm"><i>CSV</i><span></span></div><div>' + date + '</div><div>CSV file</div><div>' + size + '</div></div></div></div>' +
        '<div class="foot">File name: <div class="in"></div><div class="flt">Custom Files (*.xlsx;*.xls;*.csv)</div><div class="btn open">Open</div><div class="btn">Cancel</div></div>';
      d.querySelector(".nm span").textContent = name;
      document.documentElement.appendChild(d);
      requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
    },
    fdSelect() { const d = document.getElementById("__fd"); d.querySelector(".row").classList.add("sel"); d.querySelector(".foot .in").textContent = d.querySelector(".nm span").textContent; },
    fdClose() { const d = document.getElementById("__fd"); if (d) { d.classList.remove("on"); setTimeout(() => d.remove(), 350); } },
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
    async highlight(t, pad = 10) { await a.loc(t).evaluate((el, pad) => window.__m05.highlight(el, pad), pad); },
    async highlightAll(t, pad = 10) { await page.locator(t).evaluateAll((els, pad) => els.forEach((el) => window.__m05.highlight(el, pad)), pad); },
    async clear() { await page.evaluate(() => window.__m05.clear()); await sleep(250); },
    async focus(t, { pad = 10, hold = 900, move = true, fx, fy } = {}) {
      await a.clear(); if (move) await a.moveTo(t, { fx, fy }); await a.highlight(t, pad); await sleep(hold);
    },
    /** smooth scroll so the element's top sits `top` px below the viewport top */
    async scrollToEl(t, top = 110, ms = 1100) {
      const y = await a.loc(t).evaluate((el, top) => el.getBoundingClientRect().top + scrollY - top, top);
      await page.evaluate(([y, ms]) => window.__m05.scrollTo(y, ms), [y, ms]); await sleep(250);
    },
    async scrollTop(ms = 1000) { await page.evaluate((ms) => window.__m05.scrollTo(0, ms), ms); await sleep(250); },
    /** hover a chart element and show the tooltip the browser would show for it (its title attribute) */
    async hoverTip(t, { fx = 0.5, fy = 0.5, hold = 300 } = {}) {
      await page.evaluate(() => window.__m05.untip());
      await a.moveTo(t, { fx, fy });
      const text = await a.loc(t).getAttribute("title");
      await page.evaluate(([s, x, y]) => window.__m05.tip(s, x, y), [text, a.pos().mx, a.pos().my]); await sleep(hold);
    },
    /** one focus frame around two elements and everything between them (e.g. a run of table rows) */
    async focusUnion(t1, t2, { pad = 3, fx = 0.5, fy = 0.5, hold = 700 } = {}) {
      const b1 = await a.box(t1), b2 = await a.box(t2);
      const r = { x: Math.min(b1.x, b2.x), y: Math.min(b1.y, b2.y) };
      r.w = Math.max(b1.x + b1.width, b2.x + b2.width) - r.x; r.h = Math.max(b1.y + b1.height, b2.y + b2.height) - r.y;
      await page.evaluate(([x, y, w, h, pad]) => {
        const d = document.createElement("div"); d.className = "__hl";
        Object.assign(d.style, { left: x - pad + scrollX + "px", top: y - pad + scrollY + "px", width: w + 2 * pad + "px", height: h + 2 * pad + "px" });
        document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
      }, [r.x, r.y, r.w, r.h, pad]);
      await a.moveXY(r.x + r.w * fx, r.y + r.h * fy); await sleep(hold);
    },
    /** smooth horizontal scroll of the element's scrollable container */
    async hScroll(t, x, ms = 1200) {
      await a.loc(t).evaluate((el, [x, ms]) => new Promise((res) => {
        let sc = el; while (sc && sc.scrollWidth <= sc.clientWidth) sc = sc.parentElement;
        if (!sc) return res();
        const x0 = sc.scrollLeft, max = sc.scrollWidth - sc.clientWidth, to = Math.max(0, Math.min(max, x)), t0 = performance.now();
        const e = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
        const step = (t) => { const k = Math.min(1, (t - t0) / ms); sc.scrollLeft = x0 + (to - x0) * e(k); k < 1 ? requestAnimationFrame(step) : res(); };
        requestAnimationFrame(step);
      }), [x, ms]);
      await sleep(200);
    },
    pos: () => ({ mx, my }),
  };
  return a;
}

// ------------------------------------------------------------------ 3. the storyboard
// Scene 1: sign in, open the importer, download the real template, look at the sample file.
// Scene 2: choose the file, the column match, owner and unit match, import, result.
// Scene 3: Health Rules (why the scores are what they are), Overview, Dashboard, Accounts.
// Scene 4: one new account (score explained, history columns, audit trail) and the Company Audit Log.
function storyboard(a) {
  const p = a.page;
  const step = (n) => `main div.card:has(> h2:text-matches("^${n} ·"))`;
  const S1 = step(1), S2 = step(2), S3 = step(3);
  const mrow = (name) => `${S2} tbody tr:has(> td.font-medium:text-is("${name}"))`;
  const mcell = (name, n) => `${mrow(name)} > td >> nth=${n}`;
  const owners = `${S2} div:has(> h3:has-text("Account Owner"))`, units = `${S2} div:has(> h3:has-text("Internal Business Unit"))`;
  const tile = (n) => `main a.card >> nth=${n}`;
  const risk = (name) => `main div.card:has(h2:text-is("Top risks")) tbody tr:has(a:text-is("${name}"))`;
  const panel = (t) => `main section.card:has(> h2:text-is("${t}"))`;
  const dkpi = (n) => `main div.grid.grid-cols-2 > div.card >> nth=${n}`;
  const METRICS = 'main div.card:has(> h2:text-is("Metrics"))';
  const met = (re) => `${METRICS} tbody tr:has(> td:first-child:text-matches("${re}"))`;
  const nav = async (href, url) => {
    await a.click(`aside a[href="${href}"]`, { fx: 0.3 });
    await p.waitForURL(url); await p.waitForLoadState("networkidle");
    await p.evaluate(() => scrollTo(0, 0)); await sleep(350);
  };
  const csvText = fs.readFileSync(CSV_FILE, "utf8");
  return {
    "scene-1": {
      async setup() { await p.goto(BASE + "/login"); await p.waitForLoadState("networkidle"); await a.moveXY(1180, 640, 10); },
      intro: async () => {
        await sleep(900); await a.focus("div.rounded-xl.bg-white", { pad: 14, move: false, hold: 300 });
        await a.atPhrase("As always"); await a.moveTo("h1"); await sleep(400);
        await a.moveTo("p.muted"); await sleep(1200); await a.clear();
      },
      login: async () => {
        await a.atPhrase("because importing", 0.3);
        await a.type("#email", ADMIN_EMAIL, 75, { fx: 0.3 });
        await a.type("#password", PASSWORD, 120, { fx: 0.3 });
        await sleep(400); await a.click("button[type=submit]");
        await p.waitForURL(/\/w$/, { timeout: 20000 }); await p.waitForLoadState("networkidle"); await sleep(500);
      },
      open: async () => {
        await a.focus("aside p.uppercase", { pad: 5, fx: 0.4, hold: 300 });
        await a.atPhrase("Daniel selects Import", 0.2); await a.clear();
        await nav("/w/admin/import", "**/w/admin/import");
      },
      layout: async () => {
        await sleep(300); await a.focus("main h1", { pad: 8, fx: 0.4, hold: 300 });
        await a.atPhrase("Teams can bring in"); await a.focus("main h1 + p", { pad: 6, fx: 0.2 });
        await a.atPhrase("straight from the spreadsheets"); await a.moveTo("main h1 + p", { fx: 0.55 });
        await a.atPhrase("three simple steps"); await a.focus(S1, { pad: 6, fx: 0.15, fy: 0.3 });
        await a.atPhrase("match its columns"); await a.moveTo(S1, { fx: 0.5, fy: 0.6 });
        await a.atPhrase("and import"); await a.moveTo(S1, { fx: 0.8, fy: 0.6 });
        await sleep(900); await a.clear();
      },
      template: async () => {
        await a.focus('main a[href="/api/template"]', { pad: 6, hold: 300 });
        await a.atPhrase("Daniel selects Download", 0.1); await a.clear();
        const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 15000 }), a.click('main a[href="/api/template"]')]);
        const file = path.join(DIR.qa, dl.suggestedFilename());
        await dl.saveAs(file);
        const kb = `${Math.max(1, Math.round(fs.statSync(file).size / 1024))} KB`;
        await p.evaluate(([f, s]) => window.__m05.downloaded(f, s), [dl.suggestedFilename(), kb]);
        log(`  saved qa/${path.basename(file)} (${kb})`);
        await a.moveXY(1500, 230, 900);
        await a.atPhrase("every column it understands"); await a.moveXY(1560, 196, 700);
        await a.atPhrase("a list of the people"); await a.moveXY(1640, 196, 600);
      },
      preview: async () => {
        await p.evaluate(() => window.__m05.undownloaded()); await sleep(300);
        await p.evaluate(([n, c]) => window.__m05.sheet(n, c), [path.basename(CSV_FILE), csvText]); await sleep(700);
        await a.moveXY(1100, 160, 900);
        await a.atPhrase("It has fifteen customers"); await a.moveXY(92, 300, 900); await sleep(300); await a.moveXY(92, 760, 1200);
        await a.atPhrase("The first columns describe"); await p.evaluate(() => window.__m05.sheetCols(0, 5)); await a.moveXY(700, 180, 900);
        await a.atPhrase("its owner"); await a.moveXY(520, 220, 700);
        await a.atPhrase("its renewal date"); await a.moveXY(1050, 220, 700);
        await a.atPhrase("its parent account"); await a.moveXY(1300, 300, 700);
      },
      today: async () => {
        await a.clear(); await p.evaluate(() => window.__m05.sheetScroll(640, 1400)); await sleep(1500);
        await p.evaluate(() => window.__m05.sheetCols(6, 11)); await a.moveXY(1100, 180, 900);
        await a.atPhrase("their survey score"); await a.moveXY(1200, 300, 700);
        await a.atPhrase("how the relationship feels"); await a.moveXY(1550, 300, 800);
      },
      history: async () => {
        await a.clear(); await p.evaluate(() => window.__m05.sheetScroll(99999, 1600)); await sleep(1700);
        await p.evaluate(() => window.__m05.sheetCols(12, 16)); await a.moveXY(950, 180, 900);
        await a.atPhrase("and a year ago"); await a.moveXY(1060, 260, 700);
        await a.atPhrase("product use six months ago"); await a.moveXY(1240, 260, 700);
        await a.atPhrase("how many renewals"); await a.moveXY(1400, 260, 700);
        await a.atPhrase("how many years"); await a.moveXY(1500, 260, 700);
        await a.atPhrase("The final column"); await a.clear(); await p.evaluate(() => window.__m05.sheetCols(17, 17)); await a.moveXY(1700, 260, 800);
        await sleep(1200); await a.clear();
      },
    },
    "scene-2": {
      async setup() { await p.evaluate(() => window.__m05.unsheet()); await sleep(700); await p.evaluate(() => scrollTo(0, 0)); await a.moveXY(1100, 420, 10); },
      choose: async () => {
        await a.focus(S1, { pad: 6, fx: 0.3, fy: 0.4, hold: 200 });
        await a.atPhrase("Daniel selects Choose File", 0.1); await a.clear();
        const chooserP = p.waitForEvent("filechooser", { timeout: 10000 });
        await a.click("main input[type=file]", { fx: 0, dx: 38 });
        const chooser = await chooserP;
        const st = fs.statSync(CSV_FILE);
        const date = new Date(st.mtimeMs).toLocaleString("en-US", { month: "numeric", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
        await p.evaluate(([n, s, d]) => window.__m05.fileDialog(n, s, d), [path.basename(CSV_FILE), `${Math.max(1, Math.round(st.size / 1024))} KB`, date]);
        await sleep(500); await a.moveTo("#__fd .row", { fx: 0.18 });
        await a.atPhrase("picks the spreadsheet", 0.1); await a.click("#__fd .row", { fx: 0.18 }); await p.evaluate(() => window.__m05.fdSelect());
        await a.atPhrase("and opens it", 0.1); await a.click("#__fd .btn.open");
        await p.evaluate(() => window.__m05.fdClose());
        await chooser.setFiles(CSV_FILE);
        await p.waitForSelector(`${S1} p.muted:has-text("data row")`, { timeout: 10000 }); await sleep(300);
      },
      read: async () => {
        await a.focus(`${S1} p.muted`, { pad: 5, fx: 0.4 });
        await a.atPhrase("fifteen rows of data"); await a.moveTo(`${S1} p.muted`, { fx: 0.6 });
        await a.atPhrase("eighteen columns"); await a.moveTo(`${S1} p.muted`, { fx: 0.85 });
        await sleep(500); await a.clear();
      },
      mapping: async () => {
        await a.scrollToEl(S2, 76, 1200);
        await a.focus(`${S2} > h2`, { pad: 6, hold: 200 });
        await a.atPhrase("Each one has been matched"); await a.clear(); await a.focus(`${S2} thead th >> nth=2`, { pad: 4, fx: 0.2 });
        await a.atPhrase("the account details first"); await a.clear(); await a.focusUnion(mrow("Account Name"), mrow("Renewal Date"), { fx: 0.85 });
        await a.atPhrase("then the parent account"); await a.clear(); await a.focusUnion(mrow("Parent Account Name"), mrow("Child Segment Label"), { fx: 0.85 });
        await a.atPhrase("then each of today's numbers"); await a.clear(); await a.scrollToEl(mrow("Adoption"), 300, 900);
        await a.focusUnion(mrow("Adoption"), mrow("Executive Sponsor Engaged"), { fx: 0.85 });
        await a.atPhrase("and each of the history columns"); await a.clear(); await a.scrollToEl(mrow("ARR"), 380, 900);
        await a.focusUnion(mrow("ARR"), mrow("Years as Customer"), { fx: 0.85 });
      },
      samples: async () => {
        await a.clear(); await a.focus(mcell("ARR", 1), { pad: 4, fx: 0.2 });
        await a.atPhrase("so you can check"); await a.focus(mcell("Revenue 12 Months Ago", 1), { pad: 4, fx: 0.2 });
        await a.highlight(mcell("Adoption 6 Months Ago", 1), 4); await a.moveTo(mcell("Adoption 6 Months Ago", 1), { fx: 0.15 });
        await sleep(800);
      },
      ignore: async () => {
        await a.clear(); await a.focus(mrow("CSM Notes"), { pad: 2, fx: 0.06 });
        await a.atPhrase("set to Ignore"); await a.focus(`${mrow("CSM Notes")} select`, { pad: 4, fx: 0.4 });
        await a.atPhrase("New metric would turn"); await a.focus(`${mrow("CSM Notes")} button:has-text("New metric")`, { pad: 5 });
        await sleep(600); await a.clear();
      },
      people: async () => {
        await a.scrollToEl(owners, 420, 1000);
        await a.focus(owners, { pad: 8, fx: 0.2, fy: 0.15, hold: 200 });
        await a.atPhrase("Aisha Patel"); await a.moveTo(`${owners} select >> nth=0`, { fx: 0.4 });
        await a.atPhrase("Marcus Webb"); await a.moveTo(`${owners} select >> nth=1`, { fx: 0.4 });
        await a.atPhrase("and Reb Dol"); await a.moveTo(`${owners} select >> nth=2`, { fx: 0.4 });
        await a.atPhrase("And each team name"); await a.focus(units, { pad: 8, fx: 0.3, fy: 0.15 });
        await a.atPhrase("outlined in amber"); await a.moveTo(`${units} select >> nth=1`, { fx: 0.4 });
        await a.atPhrase("Here, everything matches"); await a.clear(); await a.highlightAll(`${S2} div.max-h-64 select`, 3);
        await sleep(1000); await a.clear();
      },
      blanks: async () => {
        await a.focus(`${S2} label:has-text("Blank cells clear")`, { pad: 6, fx: 0.05 });
        await sleep(1200); await a.clear();
      },
      import: async () => {
        await a.scrollToEl(S3, 300, 1000);
        await a.focus(`${S3} p.muted`, { pad: 6, fx: 0.1, fy: 0.3 });
        await a.atPhrase("existing ones are updated"); await a.moveTo(`${S3} p.muted`, { fx: 0.45, fy: 0.3 });
        await a.atPhrase("a row that names a parent"); await a.moveTo(`${S3} p.muted`, { fx: 0.85, fy: 0.3 });
        await a.atPhrase("Daniel selects Import", 0.2); await a.clear();
        await a.click(`${S3} button.btn-primary`);
        await p.waitForSelector(`${S3} div.bg-emerald-50`, { timeout: 30000 }); await p.waitForLoadState("networkidle"); await sleep(300);
      },
      result: async () => {
        await a.scrollToEl(S3, 120, 900); // the page grows when the result appears: bring all of step 3 into view
        await a.focus(`${S3} div.bg-emerald-50`, { pad: 4, fx: 0.15 });
        await a.atPhrase("Eight accounts created"); await a.moveTo(`${S3} div.bg-emerald-50 p`, { fx: 0.32 });
        await a.atPhrase("seven updated"); await a.moveTo(`${S3} div.bg-emerald-50 p`, { fx: 0.55 });
        await a.atPhrase("and zero issues"); await a.moveTo(`${S3} div.bg-emerald-50 p`, { fx: 0.9 });
        await a.atPhrase("would be listed right here"); await a.moveTo(`${S3} div.bg-emerald-50`, { fx: 0.4, fy: 0.8 });
        await sleep(1400); await a.clear();
      },
    },
    "scene-3": {
      async setup() { await a.moveXY(900, 560, 10); },
      rules: async () => {
        await a.atPhrase("using the Health Rules", 0.3);
        await nav("/w/admin/rules", "**/w/admin/rules");
        await a.focus("main h1", { pad: 8, fx: 0.4, hold: 200 });
        await a.atPhrase("Every account starts"); await a.focus("main h1 + p", { pad: 6, fx: 0.1 });
        await a.atPhrase("Each rule that applies"); await a.moveTo("main h1 + p", { fx: 0.62 });
        await a.atPhrase("Seventy or more is Green"); await a.moveTo("main h1 + p", { fx: 0.3 });
      },
      fires: async () => {
        const title = 'main >> text="Renewal at risk: renewal inside 90 days with weak adoption or negative sentiment"';
        await a.clear(); await a.scrollToEl(title, 380, 1000);
        await a.focus(title, { pad: 6, fx: 0.3 });
        await a.atPhrase("less than ninety days away"); await a.moveTo(`${title} >> xpath=following-sibling::*[1]`, { fx: 0.15 });
        await a.atPhrase("product use is low"); await a.moveTo(`${title} >> xpath=following-sibling::*[1]`, { fx: 0.45 });
        await a.atPhrase("Right now it applies"); await a.focus('main >> text="fires on 5 account(s)" >> nth=0', { pad: 5 });
        await sleep(900); await a.clear();
      },
      overview: async () => {
        await a.atPhrase("Daniel opens the Overview", 0.3);
        await nav("/w", /\/w$/);
        await a.atPhrase("fifteen accounts in view"); await a.focus(tile(0), { pad: 5, fx: 0.25, fy: 0.55 });
        await a.atPhrase("Seven are Green"); await a.focus(tile(1), { pad: 5, fx: 0.25, fy: 0.55 });
        await a.atPhrase("three are Amber"); await a.focus(tile(2), { pad: 5, fx: 0.25, fy: 0.55 });
        await a.atPhrase("five are Red"); await a.focus(tile(3), { pad: 5, fx: 0.25, fy: 0.55 });
        await a.atPhrase("Six renewals"); await a.focus(tile(4), { pad: 5, fx: 0.25, fy: 0.55 });
        await a.atPhrase("five of them are at risk"); await a.moveTo(tile(4), { fx: 0.3, fy: 0.78 });
      },
      risks: async () => {
        await a.clear(); await a.focus('main div.card:has(h2:text-is("Top risks"))', { pad: 6, fx: 0.15, fy: 0.06, hold: 200 });
        await a.atPhrase("Harborview Hotels, which"); await a.clear(); await a.focus(risk("Harborview Hotels"), { pad: 2, fx: 0.08 });
        await a.atPhrase("Northwind Retail Germany, which"); await a.focus(risk("Northwind Retail Germany"), { pad: 2, fx: 0.08 });
        await a.atPhrase("Each one shows the rule"); await a.clear(); await a.highlight(`${risk("Harborview Hotels")} > td >> nth=4`, 4);
        await a.focus(`${risk("Northwind Retail Germany")} > td >> nth=4`, { pad: 4, fx: 0.3 });
        await sleep(900); await a.clear();
      },
      dashboard: async () => {
        await nav("/w/dashboard", "**/w/dashboard");
        await a.atPhrase("the money figures switch on"); await a.focus(dkpi(3), { pad: 5, fx: 0.3, fy: 0.3 });
        await a.atPhrase("Two point one million"); await a.moveTo(`${dkpi(3)} >> div.text-2xl`, { fx: 0.4 });
        await a.atPhrase("out of six point six"); await a.moveTo(`${dkpi(3)} >> div.text-xs`, { fx: 0.5 });
      },
      charts: async () => {
        await a.clear(); await a.scrollToEl(panel("Portfolio health distribution"), 86, 1100);
        await a.focus(`${panel("Portfolio health distribution")} div.mt-5`, { pad: 6, fx: 0.3 });
        await a.atPhrase("between Green, Amber and Red"); await a.moveTo(`${panel("Portfolio health distribution")} div.mt-5`, { fx: 0.85, fy: 0.85 });
        await a.atPhrase("the renewal pipeline"); await a.clear(); await a.focus(panel("Renewal pipeline & risk horizon"), { pad: 6, fx: 0.2, fy: 0.5 });
        await a.atPhrase("how soon each"); await a.moveTo(panel("Renewal pipeline & risk horizon"), { fx: 0.5, fy: 0.75 });
        await sleep(600); await a.clear();
      },
      trend: async () => {
        await a.focus(panel("Average health score trend"), { pad: 6, fx: 0.3, fy: 0.15 });
        await a.atPhrase("Retentia's own score history starts today"); await a.moveTo(panel("Average health score trend"), { fx: 0.93, fy: 0.37 });
        await sleep(1500); await a.clear();
      },
      families: async () => {
        await a.scrollToEl(panel("Top parent account families"), 520, 1200);
        await a.focus(panel("Top parent account families"), { pad: 6, fx: 0.2, fy: 0.15 });
        await a.atPhrase("one parent and two child"); await a.moveTo(`${panel("Top parent account families")} tbody td >> nth=1`, { fx: 0.7 });
        await a.atPhrase("two million dollars"); await a.moveTo(`${panel("Top parent account families")} tbody td >> nth=2`, { fx: 0.7 });
        await sleep(900); await a.clear();
      },
      accounts: async () => {
        await nav("/w/accounts", "**/w/accounts");
        await a.focus("main table thead", { pad: 4, fx: 0.1, hold: 200 });
        await a.atPhrase("with its health"); await a.clear(); await a.moveTo("main table thead th >> nth=1");
        await a.atPhrase("its owner"); await a.moveTo("main table thead th >> nth=2");
        await a.atPhrase("its renewal date"); await a.moveTo("main table thead th >> nth=4");
        await a.atPhrase("including the history"); await a.hScroll("main table", 99999, 1600);
        await a.focus('main table thead th:text-is("Adoption 6 Months Ago")', { pad: 4 });
        await a.atPhrase("ready to search"); await a.clear(); await a.hScroll("main table", 0, 1200);
        await a.focus('main input[placeholder="Search account"]', { pad: 5, fx: 0.4, hold: 1200 }); await a.clear();
      },
    },
    "scene-4": {
      async setup() { await a.moveXY(900, 560, 10); },
      open: async () => {
        await a.focus('main a:text-is("Harborview Hotels")', { pad: 5, hold: 300 });
        await a.clear(); await a.click('main a:text-is("Harborview Hotels")');
        await p.waitForURL(/\/w\/accounts\/\d+/); await p.waitForLoadState("networkidle"); await sleep(300);
        await a.focus("main h1", { pad: 6, fx: 0.4, hold: 200 });
      },
      explain: async () => {
        const card = 'main div.card:has(h2:text-is("Health score explained"))';
        await a.clear(); await a.focus(card, { pad: 6, fx: 0.3, fy: 0.08 });
        await a.atPhrase("four rules apply"); await a.moveTo(`${card} >> text="Starting base score"`, { fx: 0.5 });
        await a.atPhrase("renewal at risk"); await a.moveTo(`${card} >> text=/^Renewal at risk/ >> nth=0`, { fx: 0.4 });
        await a.atPhrase("low product use"); await a.moveTo(`${card} >> text="Low adoption" >> nth=0`, { fx: 0.5 });
        await a.atPhrase("a strained relationship"); await a.moveTo(`${card} >> text="Negative sentiment" >> nth=0`, { fx: 0.5 });
        await a.atPhrase("and a negative survey"); await a.moveTo(`${card} >> text="NPS detractor territory" >> nth=0`, { fx: 0.5 });
        await a.atPhrase("That leaves twenty-five"); await a.clear(); await a.focus(`${card} >> text="Final score"`, { pad: 6, fx: 0.5 });
        await a.atPhrase("which is Red"); await a.focus(`${card} > div >> nth=0`, { pad: 4, fx: 0.95 });
        await sleep(600); await a.clear();
      },
      history: async () => {
        await a.scrollToEl(METRICS, 70, 1200);
        await a.atPhrase("Product use is thirty-eight"); await a.focus(met("^Adoption\\s*↑"), { pad: 2, fx: 0.33 });
        await a.atPhrase("down from sixty-one"); await a.focus(met("^Adoption 6 Months Ago"), { pad: 2, fx: 0.33 });
        await a.atPhrase("Yearly revenue has fallen"); await a.focus(met("^Revenue 12 Months Ago"), { pad: 2, fx: 0.33 });
        await a.atPhrase("to six hundred and twenty"); await a.focus(met("^ARR"), { pad: 2, fx: 0.33 });
        await a.atPhrase("five-year customer"); await a.focus(met("^Years as Customer"), { pad: 2, fx: 0.33 });
        await a.atPhrase("four renewals behind it"); await a.focus(met("^Renewals Completed"), { pad: 2, fx: 0.33 });
        await sleep(600); await a.clear();
      },
      source: async () => {
        await a.highlightAll(`${METRICS} tbody td:nth-child(4)`, 3);
        await a.moveTo(`${met("^ARR")} td >> nth=3`, { fx: 0.3 }); await sleep(1800); await a.clear();
      },
      accountlog: async () => {
        await a.scrollToEl("main table >> nth=-1", 600, 1200);
        await a.focus("main table >> nth=-1", { pad: 6, fx: 0.4, fy: 0.3 });
        await a.atPhrase("from which file"); await a.moveTo("main table >> nth=-1 >> tbody td >> nth=3", { fx: 0.2, fy: 0.2 });
        await a.atPhrase("who ran it"); await a.moveTo("main table >> nth=-1 >> tbody td >> nth=1", { fx: 0.5 });
        await sleep(800); await a.clear();
      },
      audit: async () => {
        await nav("/w/admin/audit", "**/w/admin/audit");
        const r = (n) => `main table tbody tr >> nth=${n}`;
        await a.focus(r(0), { pad: 2, fx: 0.5 });
        await a.atPhrase("the file name"); await a.moveTo(`${r(0)} >> td >> nth=4`, { fx: 0.2 });
        await a.atPhrase("eight created"); await a.moveTo(`${r(0)} >> td >> nth=4`, { fx: 0.55 });
        await a.atPhrase("and zero errors"); await a.moveTo(`${r(0)} >> td >> nth=4`, { fx: 0.9 });
        await a.atPhrase("followed by one entry"); await a.clear(); await a.focusUnion(r(1), r(7), { fx: 0.4 });
        await sleep(1200); await a.clear();
      },
      wrap: async () => {
        await a.moveXY(1000, 600, 1200);
        await a.atPhrase("scored by your own rules"); await a.focus('aside a[href="/w/admin/import"]', { pad: 5, fx: 0.3 });
        await sleep(2200); await a.clear(); await a.moveXY(1500, 640, 1200);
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
const SECTIONS = SCENES.length - 1;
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
  <div class="step">${outro ? `${SECTIONS} of ${SECTIONS} sections` : `Section ${Number(num)} of ${SECTIONS}`}</div></div>
  </div></body></html>`;
}
async function renderCards() {
  const browser = await chromium.launch({ args: ["--force-color-profile=srgb"] });
  const out = [];
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const specs = SCENES.slice(1).map((s, i) => ({ id: `card-0${i + 1}`, num: String(i + 1).padStart(2, "0"), title: s.card, from: (i * 100) / SECTIONS, to: ((i + 1) * 100) / SECTIONS }));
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
  log("Mixing and encoding module-05-import-excel-csv.mp4…");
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
