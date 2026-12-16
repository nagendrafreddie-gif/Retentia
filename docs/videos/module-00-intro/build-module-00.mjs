// Module 0 · Executive Introduction: builds module-00-intro.mp4 from the three-slide deck
// "Retentia_ Lean Customer Success Early Warning.pptx", recreated as 1080p infographic scenes.
//
//   1. voices every narration beat with Edge neural TTS (same voice and rate as Module 1)  -> audio/*.mp3
//   2. renders the opening card, three infographic scenes, two section cards and the outro as
//      deterministic HTML/CSS/SVG animations, frame by frame at 30 fps in headless Chromium -> segments/*.mp4
//      (no app server, no database: nothing touches :3000 or any running recording)
//   3. joins them with cross-dissolves, lays the voice on its cues, loops the music under it and rides
//      its volume (ducked under the voice, swelled on the opening, cards and outro), ends on a silent slate
//   4. checks: key frames of every segment, loudness (ebur128) and music levels (volumedetect) -> qa/
//
// Run from retentia/:  node docs/videos/module-00-intro/build-module-00.mjs
//   ONLY=voice     voice only (prints clip lengths)
//   ONLY=assemble  re-mix from existing segments/ without re-rendering

import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { chromium } from "playwright";
import { MODULE, SCENES, ttsText } from "./narration.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, "../../..");
const VOICE = process.env.VOICE || "en-US-JennyNeural";
const RATE = process.env.RATE || "-9%";
const W = 1920, H = 1080, FPS = 30;
const OPEN_SECONDS = 4.6;   // opening title card
const CARD_SECONDS = 3.5;   // section cards
const OUTRO_SECONDS = 4.4;  // closing card
const BLANK_SECONDS = 1.5;  // clean silent slate at the very end (to prepend ahead of Module 1)
const XFADE = 0.8;          // cross-dissolve between segments
const OUTRO_XFADE = 1.0;    // outro -> blank slate
const PREROLL = 1.3, GAP = 0.75, TAIL = 1.5;
const SLATE = "#0F172A", LIGHT = "#F8FAFC", INDIGO = "#4F46E5";
const GREEN = "#059669", AMBER = "#D97706", RED = "#DC2626";
const MUSIC_DUCK = 0.13, MUSIC_SWELL = 0.70, MUSIC_LUFS = -17, VOICE_LUFS = -16;

const DIR = {
  audio: path.join(HERE, "audio"), segments: path.join(HERE, "segments"),
  qa: path.join(HERE, "qa"), work: path.join(HERE, ".work"),
};
for (const d of Object.values(DIR)) fs.mkdirSync(d, { recursive: true });
const OUT = path.join(HERE, "module-00-intro.mp4");

const log = (...a) => console.log(`[m00 ${new Date().toISOString().slice(11, 19)}]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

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
/** Voice clips are padded by Edge TTS with a little silence; measure the speech itself so cues land on the words. */
function speechBounds(file) {
  const e = ffmpeg(["-i", file, "-af", "silencedetect=noise=-45dB:d=0.08", "-f", "null", "-"]);
  const dur = duration(file);
  const starts = [...e.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
  const ends = [...e.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  const lead = starts.length && starts[0] < 0.05 && ends.length ? ends[0] : 0;
  const lastStart = starts.length ? starts[starts.length - 1] : dur;
  const trail = lastStart > dur - 1.5 && lastStart > lead ? dur - lastStart : 0;
  return { dur, lead, speech: dur - lead - trail };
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
      clips[id] = { file: raw, text, ...speechBounds(raw) };
    }
  const total = Object.values(clips).reduce((s, c) => s + c.speech, 0);
  log(`Voice: ${Object.keys(clips).length} clips, ${total.toFixed(1)} s of speech (${VOICE}, ${RATE})`);
  return clips;
}

/** Scene timing: when each beat starts (clip start, in scene seconds) and a helper to find a phrase inside a beat. */
function sceneTiming(scene, clips) {
  let t = PREROLL;
  const cues = [];
  for (const [key, text] of Object.entries(scene.beats)) {
    const c = clips[`${scene.id}-${key}`];
    cues.push({ id: `${scene.id}-${key}`, key, at: t, speechAt: t + c.lead, speech: c.speech, dur: c.dur, text });
    t += c.lead + c.speech + GAP;
  }
  const len = t - GAP + TAIL;
  const beat = Object.fromEntries(cues.map((c) => [c.key, c]));
  /** time a phrase is spoken: proportional position of the phrase's first letter within the beat's text */
  const at = (key, phrase) => {
    const c = beat[key];
    if (!phrase) return c.speechAt;
    const i = c.text.indexOf(phrase);
    if (i < 0) throw new Error(`Phrase "${phrase}" not in ${c.id}`);
    return c.speechAt + c.speech * (i / c.text.length);
  };
  return { cues, len, at };
}

// ------------------------------------------------------------------ 2. pictures (deterministic HTML animation)
const LOGO_SVG = fs.readFileSync(path.join(APP, "public", "brand-logo.svg"), "utf8");
const s = (x) => `${x.toFixed(3)}s`;

/** Shared page shell: every animation is a CSS animation whose clock the renderer sets frame by frame. */
function page(body, css, bg = LIGHT) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${W}px;height:${H}px;background:${bg};overflow:hidden;font-family:"Segoe UI",ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;color:${SLATE}}
  .abs{position:absolute}
  .logo svg{width:100%;height:100%;display:block}
  @keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
  @keyframes fade{from{opacity:0}to{opacity:1}}
  @keyframes fadeOut{from{opacity:1}to{opacity:0}}
  @keyframes pop{0%{opacity:0;transform:scale(.6)}70%{opacity:1;transform:scale(1.08)}100%{opacity:1;transform:scale(1)}}
  @keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
  @keyframes pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.35);opacity:.55}}
  @keyframes breathe{from{opacity:.35}to{opacity:1}}
  ${css}
  </style></head><body>${body}
  <script>
  window.setT = (t) => {
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
    for (const el of document.querySelectorAll("[data-count]")) {
      const to = +el.dataset.count, at = +el.dataset.at, d = +(el.dataset.dur || 1.6);
      const k = Math.min(1, Math.max(0, (t - at) / d)), e = 1 - Math.pow(1 - k, 3);
      el.firstChild.nodeValue = String(Math.round(to * e));
    }
  };
  </script></body></html>`;
}
const anim = (name, at, dur = 0.8, ease = "cubic-bezier(.2,.7,.2,1)", fill = "both") => `${name} ${s(dur)} ${ease} ${s(at)} ${fill}`;

/** Light-scene chrome: eyebrow + headline top left, brand mark top right, three-part progress at the bottom. */
function chrome(scene, part, css = "") {
  const steps = [1, 2, 3].map((n) => `<div class="pseg ${n < part ? "done" : n === part ? "now" : ""}"><i></i></div>`).join("");
  return {
    css: `
    .bgglow{position:absolute;right:-380px;top:-420px;width:1200px;height:1200px;background:radial-gradient(circle,rgba(79,70,229,.07),rgba(79,70,229,0) 62%)}
    .head{left:140px;top:104px}
    .eyebrow{color:${INDIGO};font-size:22px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;animation:${anim("rise", 0.15)}}
    .title{margin-top:14px;font-size:62px;font-weight:700;letter-spacing:-.015em;line-height:1.1;animation:${anim("rise", 0.3)}}
    .accent{margin-top:26px;width:76px;height:5px;border-radius:5px;background:${INDIGO};transform-origin:left;animation:${anim("grow", 0.55, 0.9)}}
    .brand{right:140px;top:108px;display:flex;align-items:center;gap:14px;animation:${anim("fade", 0.2)}}
    .brand .logo{width:44px;height:44px;border-radius:11px;overflow:hidden}
    .brand span{font-size:24px;font-weight:600;color:#334155}
    .prog{left:140px;bottom:70px;display:flex;align-items:center;gap:12px;animation:${anim("fade", 0.4)}}
    .pseg{width:96px;height:5px;border-radius:5px;background:#E2E8F0;overflow:hidden}
    .pseg i{display:block;height:100%;width:100%;background:${INDIGO};transform-origin:left;transform:scaleX(0)}
    .pseg.done i{transform:none}
    .pseg.now i{animation:grow 1.6s cubic-bezier(.4,0,.2,1) .6s both}
    .plabel{margin-left:10px;color:#64748B;font-size:19px;letter-spacing:.06em}
    .card{position:absolute;background:#fff;border:1px solid #E2E8F0;border-radius:24px;box-shadow:0 1px 2px rgba(15,23,42,.04),0 12px 32px rgba(15,23,42,.06)}
    ${css}`,
    html: `<div class="bgglow"></div>
    <div class="abs head"><div class="eyebrow">${scene.eyebrow}</div><div class="title">${scene.title}</div><div class="accent"></div></div>
    <div class="abs brand"><div class="logo">${LOGO_SVG}</div><span>Retentia</span></div>
    <div class="abs prog">${steps}<span class="plabel">Part ${part} of 3</span></div>`,
  };
}

// --- Scene 1 · The Enterprise CS ROI Trap (slide 1)
function scene1Html(scene, T) {
  const t80 = T.at("a", "eighty percent"), t12 = T.at("b"), tBurn = T.at("c");
  // 100-cell waffle: 12 core features (green), 8 neutral, 80 rarely or never used (amber)
  const cells = Array.from({ length: 100 }, (_, i) => {
    const kind = i < 12 ? "core" : i < 20 ? "mid" : "unused";
    const delay = kind === "unused" ? t80 - 0.2 + (i - 20) * 0.018 : kind === "core" ? t12 - 0.1 + i * 0.05 : 0;
    return `<i class="${kind}" style="animation-delay:${0.9 + i * 0.006}s${kind !== "mid" ? `,${s(delay)}` : ""}"></i>`;
  }).join("");
  const c = chrome(scene, 1, `
    .left{left:140px;top:318px;width:1010px;height:590px;padding:62px 60px;display:flex;gap:64px;animation:${anim("rise", 0.7)}}
    .waffle{display:grid;grid-template-columns:repeat(10,38px);gap:9px;align-content:start}
    .waffle i{display:block;width:38px;height:38px;border-radius:9px;background:#E0E7FF}
    .waffle i.unused{animation:cellIn .5s ease both,toAmber .45s ease both}
    .waffle i.core{animation:cellIn .5s ease both,toGreen .5s cubic-bezier(.2,.7,.2,1) both}
    .waffle i.mid{animation:cellIn .5s ease both;background:#CBD5E1}
    @keyframes cellIn{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
    @keyframes toAmber{from{background:#E0E7FF}to{background:#FCD9A0}}
    @keyframes toGreen{0%{background:#E0E7FF;transform:scale(1)}60%{background:#10B981;transform:scale(1.18)}100%{background:#10B981;transform:scale(1)}}
    .stat{display:flex;flex-direction:column;justify-content:flex-start;padding-top:6px}
    .big{font-size:176px;font-weight:800;line-height:.95;letter-spacing:-.03em;color:${AMBER};animation:${anim("fade", t80 - 0.3, 0.6)}}
    .big small{font-size:.55em;font-weight:800;margin-left:4px}
    .lbl{margin-top:26px;font-size:34px;font-weight:700;line-height:1.2;max-width:400px;animation:${anim("rise", t80 + 0.4)}}
    .src{margin-top:18px;font-size:20px;color:#64748B;line-height:1.4;max-width:400px;animation:${anim("rise", T.at("a", "Pendo") )}}
    .legend{margin-top:auto;display:flex;flex-direction:column;gap:12px;font-size:21px;color:#334155}
    .legend div{display:flex;align-items:center;gap:12px}
    .legend b{width:20px;height:20px;border-radius:6px;display:inline-block}
    .lg1{animation:${anim("rise", t80 + 1.2)}} .lg2{animation:${anim("rise", t12 + 0.3)}}
    .core-card{left:1190px;top:318px;width:590px;height:318px;padding:42px 48px;animation:${anim("rise", t12 - 0.5)}}
    .core-card .num{font-size:104px;font-weight:800;line-height:1;color:${GREEN};letter-spacing:-.03em}
    .core-card .num small{font-size:.55em}
    .core-card p{margin-top:12px;font-size:26px;color:#1E293B;line-height:1.35}
    .bars{margin-top:26px;display:flex;flex-direction:column;gap:14px}
    .bar{display:flex;align-items:center;gap:16px;font-size:19px;color:#475569}
    .bar span{width:122px}
    .track{flex:1;height:14px;border-radius:14px;background:#F1F5F9;overflow:hidden}
    .track i{display:block;height:100%;border-radius:14px;background:#10B981;transform-origin:left}
    .bar em{font-style:normal;font-weight:700;color:${GREEN};width:56px;text-align:right}
    .b1 i{width:12%;animation:${anim("grow", t12 + 0.6, 1.1)}} .b2 i{width:80%;animation:${anim("grow", T.at("b", "eighty percent") + 0.1, 1.4)}}
    .b1{animation:${anim("fade", t12 + 0.4, 0.5)}} .b2{animation:${anim("fade", T.at("b", "eighty percent") - 0.1, 0.5)}}
    .burn{left:1190px;top:666px;width:590px;height:242px;padding:40px 48px;background:${SLATE};border:0;border-radius:24px;animation:${anim("rise", tBurn - 0.4)}}
    .burn h3{color:#F8FAFC;font-size:32px;font-weight:700;line-height:1.25}
    .meter{margin-top:30px;display:flex;align-items:center;gap:16px;color:#94A3B8;font-size:19px}
    .meter .track{background:#1E293B}
    .meter .track i{width:100%;background:linear-gradient(90deg,${RED},#F59E0B);transform-origin:left;animation:drain 3.2s cubic-bezier(.4,0,.2,1) ${s(tBurn + 0.8)} both}
    @keyframes drain{from{transform:scaleX(1)}to{transform:scaleX(.18)}}
    .dot{width:14px;height:14px;border-radius:50%;background:${RED};animation:pulse 1.4s ease-in-out ${s(tBurn + 0.8)} infinite both}
  `);
  return page(`${c.html}
    <div class="card left">
      <div class="waffle">${cells}</div>
      <div class="stat">
        <div class="big"><span data-count="80" data-at="${(t80 - 0.3).toFixed(3)}" data-dur="1.8">0</span><small>%</small></div>
        <div class="lbl">Software features rarely or never used</div>
        <div class="src">Source: Pendo Feature Adoption Report (615 subscriptions)</div>
        <div class="legend">
          <div class="lg1"><b style="background:#FCD9A0"></b>Rarely or never used</div>
          <div class="lg2"><b style="background:#10B981"></b>Core features</div>
        </div>
      </div>
    </div>
    <div class="card core-card">
      <div class="num"><span data-count="12" data-at="${(t12 - 0.2).toFixed(3)}" data-dur="1.2">0</span><small>%</small></div>
      <p>Core features driving 80% of daily usage.</p>
      <div class="bars">
        <div class="bar b1"><span>Features</span><div class="track"><i></i></div><em>12%</em></div>
        <div class="bar b2"><span>Daily usage</span><div class="track"><i></i></div><em>80%</em></div>
      </div>
    </div>
    <div class="card burn">
      <h3>Heavy CS suites burn budget before proving ROI.</h3>
      <div class="meter"><div class="dot"></div><span>Budget</span><div class="track"><i></i></div></div>
    </div>`, c.css);
}

// --- Scene 2 · Introducing Retentia: three pillars (slide 2)
const ICON = {
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>`,
  trend: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/><path d="M16 8h4v4"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
};
function scene2Html(scene, T) {
  const tb = T.at("b", "Early warning"), tc = T.at("c"), td = T.at("d");
  const card =(i, at, next, color, tint, icon, status, title, text, viz) => `
    <div class="card pillar p${i}" style="left:${140 + i * 560}px;animation:${anim("rise", at - 0.35, 0.9)},${anim("hlOn", at - 0.2, 0.6, "ease")}${next ? `,${anim("hlOff", next - 0.3, 0.6, "ease", "forwards")}` : ""}">
      <div class="strip" style="background:${color}"></div>
      <div class="top"><div class="ico" style="background:${tint};color:${color}">${icon}</div>
        <div class="chip" style="color:${color};background:${tint};animation:${anim("pop", at + 0.5, 0.6)}"><i style="background:${color}"></i>${status}</div></div>
      <h3>${title}</h3><p>${text}</p><div class="viz">${viz}</div>
    </div>`;
  // Early warning: a health line that slips quietly, flagged at the first dip
  const ew = `<svg viewBox="0 0 420 120" width="420" height="120">
      <line x1="0" y1="110" x2="420" y2="110" stroke="#E2E8F0" stroke-width="2"/>
      <path class="spark" d="M4 28 C 60 26, 90 30, 130 34 S 200 44, 240 52 S 320 74, 416 92" fill="none" stroke="#F59E0B" stroke-width="4" stroke-linecap="round" pathLength="1"/>
      <line class="flagline" x1="186" y1="10" x2="186" y2="110" stroke="#F59E0B" stroke-width="2" stroke-dasharray="5 6"/>
      <circle class="flagdot" cx="186" cy="42" r="9" fill="#F59E0B" stroke="#fff" stroke-width="3"/>
    </svg><div class="vcap flagcap">Flagged early</div>`;
  // Risk mitigation: alerts sorted so the at-risk account comes first
  const rows = [["High", RED, "#FEE2E2", 0.9], ["Medium", AMBER, "#FEF3C7", 1.2], ["Low", GREEN, "#D1FAE5", 1.5]]
    .map(([l, c, bg, d]) => `<div class="arow" style="animation:${anim("rise", tc + d, 0.6)}"><i style="background:${c}"></i><b></b><span style="color:${c};background:${bg}">${l}</span></div>`).join("");
  // Churn mitigation: account health ring moves from amber back to green, renewal protected
  const ring = `<div class="ringwrap"><svg viewBox="0 0 120 120" width="112" height="112">
      <circle cx="60" cy="60" r="48" fill="none" stroke="#F1F5F9" stroke-width="12"/>
      <circle class="ra" cx="60" cy="60" r="48" fill="none" stroke="#F59E0B" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="100" transform="rotate(-90 60 60)"/>
      <circle class="rg" cx="60" cy="60" r="48" fill="none" stroke="#10B981" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="100" transform="rotate(-90 60 60)"/>
    </svg><div class="rtext"><div class="rl">Renewal</div><div class="rp"><span class="ok">${ICON.check}</span>Protected</div></div></div>`;
  const c = chrome(scene, 2, `
    .pillar{top:330px;width:520px;height:560px;padding:46px 44px;overflow:hidden}
    .strip{position:absolute;left:0;right:0;top:0;height:6px}
    @keyframes hlOn{from{box-shadow:0 12px 32px rgba(15,23,42,.06),0 0 0 0 rgba(79,70,229,0)}to{box-shadow:0 20px 48px rgba(79,70,229,.16),0 0 0 3px ${INDIGO}}}
    @keyframes hlOff{from{box-shadow:0 20px 48px rgba(79,70,229,.16),0 0 0 3px ${INDIGO}}to{box-shadow:0 12px 32px rgba(15,23,42,.06),0 0 0 0 rgba(79,70,229,0)}}
    .top{display:flex;align-items:center;justify-content:space-between}
    .ico{width:80px;height:80px;border-radius:20px;display:flex;align-items:center;justify-content:center}
    .ico svg{width:40px;height:40px}
    .chip{display:flex;align-items:center;gap:10px;padding:8px 16px;border-radius:999px;font-size:19px;font-weight:700;letter-spacing:.02em}
    .chip i{width:10px;height:10px;border-radius:50%}
    .pillar h3{margin-top:38px;font-size:38px;font-weight:700;letter-spacing:-.01em}
    .pillar p{margin-top:14px;font-size:25px;line-height:1.42;color:#475569;min-height:72px}
    .viz{position:absolute;left:44px;right:44px;bottom:42px;height:150px}
    .spark{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 1.8s cubic-bezier(.4,0,.2,1) ${s(tb + 0.6)} both}
    @keyframes draw{to{stroke-dashoffset:0}}
    .flagline{animation:${anim("fade", tb + 1.6, 0.5)}} .flagdot{transform-box:fill-box;transform-origin:center;animation:${anim("pop", tb + 1.5, 0.6)},pulse 1.6s ease-in-out ${s(tb + 2.2)} infinite}
    .vcap{font-size:19px;font-weight:600;color:${AMBER};margin-top:6px}
    .flagcap{position:absolute;left:200px;top:0;animation:${anim("fade", T.at("b", "silent account decay") + 0.4, 0.5)}}
    .arow{display:flex;align-items:center;gap:14px;height:40px;margin-bottom:8px;padding:0 14px;border:1px solid #F1F5F9;border-radius:12px;background:#F8FAFC}
    .arow i{width:10px;height:10px;border-radius:50%}
    .arow b{flex:1;height:10px;border-radius:10px;background:#E2E8F0}
    .arow span{font-size:17px;font-weight:700;padding:3px 12px;border-radius:999px}
    .ringwrap{display:flex;align-items:center;gap:26px;height:150px}
    .ra{stroke-dashoffset:100;animation:ringA 1.0s ease ${s(td + 0.6)} both,${anim("fadeOut", td + 2.0, 0.5, "ease", "forwards")}}
    @keyframes ringA{to{stroke-dashoffset:52}}
    .rg{stroke-dashoffset:100;animation:ringG 1.4s cubic-bezier(.2,.7,.2,1) ${s(td + 1.8)} both}
    @keyframes ringG{to{stroke-dashoffset:12}}
    .rl{font-size:20px;color:#64748B} .rp{display:flex;align-items:center;gap:10px;margin-top:6px;font-size:28px;font-weight:700;color:${GREEN};animation:${anim("rise", td + 2.4, 0.6)}}
    .ok{width:30px;height:30px;border-radius:50%;background:#D1FAE5;display:flex;align-items:center;justify-content:center}
    .ok svg{width:18px;height:18px}
  `);
  return page(`${c.html}
    ${card(0, tb, tc, AMBER, "#FEF3C7", ICON.bell, "Warning", "Early Warning Systems", "Transparent rules flag silent account decay early.", ew)}
    ${card(1, tc, td, RED, "#FEE2E2", ICON.shield, "At risk", "Risk Mitigation", "Actionable alerts prioritize at-risk accounts before escalation.", rows)}
    ${card(2, td, null, GREEN, "#D1FAE5", ICON.trend, "Healthy", "Churn Mitigation", "Proactive interventions protect renewals without heavy admin.", ring)}`, c.css);
}

// --- Scene 3 · Executive Outcomes (slide 3)
function scene3Html(scene, T) {
  const ta = T.at("a"), tb = T.at("b"), tc = T.at("c"), td = T.at("d");
  const col = (i, at, next, inner) => `<div class="card out" style="left:${140 + i * 560}px;animation:${anim("rise", at - 0.4, 0.9)},${anim("hlOn", at - 0.2, 0.6, "ease")}${next ? `,${anim("hlOff", next - 0.3, 0.6, "ease", "forwards")}` : ""}">${inner}</div>`;
  const c = chrome(scene, 3, `
    .out{top:318px;width:520px;height:470px;padding:44px 44px}
    @keyframes hlOn{from{box-shadow:0 12px 32px rgba(15,23,42,.06),0 0 0 0 rgba(79,70,229,0)}to{box-shadow:0 20px 48px rgba(79,70,229,.16),0 0 0 3px ${INDIGO}}}
    @keyframes hlOff{from{box-shadow:0 20px 48px rgba(79,70,229,.16),0 0 0 3px ${INDIGO}}to{box-shadow:0 12px 32px rgba(15,23,42,.06),0 0 0 0 rgba(79,70,229,0)}}
    .metric{font-size:96px;font-weight:800;line-height:1;letter-spacing:-.03em}
    .metric small{font-size:.6em}
    .out p{margin-top:16px;font-size:25px;line-height:1.42;color:#475569}
    .viz{position:absolute;left:44px;right:44px;bottom:44px}
    .flow{display:flex;align-items:center;gap:12px}
    .pill{padding:10px 16px;border-radius:12px;font-size:19px;font-weight:700;white-space:nowrap}
    .arrow{flex:1;height:3px;background:${INDIGO};transform-origin:left;position:relative}
    .arrow:after{content:"";position:absolute;right:-2px;top:-6px;border-left:12px solid ${INDIGO};border-top:7px solid transparent;border-bottom:7px solid transparent}
    .setup{margin-top:22px;display:flex;align-items:center;gap:14px;font-size:19px;color:#94A3B8}
    .setup .track{flex:1;height:12px;border-radius:12px;background:repeating-linear-gradient(90deg,#E2E8F0 0 18px,transparent 18px 26px);position:relative}
    .strike{position:absolute;left:-4px;right:-4px;top:5px;height:3px;background:${RED};transform-origin:left}
    .score{display:flex;align-items:center;gap:26px}
    .r100{stroke-dashoffset:100;animation:ring100 1.6s cubic-bezier(.4,0,.2,1) ${s(tb + 0.2)} both}
    @keyframes ring100{to{stroke-dashoffset:0}}
    .ticks{display:flex;flex-direction:column;gap:10px;font-size:20px;color:#334155}
    .ticks div{display:flex;align-items:center;gap:10px}
    .ok{width:26px;height:26px;border-radius:50%;background:#D1FAE5;color:${GREEN};display:flex;align-items:center;justify-content:center}
    .ok svg{width:15px;height:15px}
    .cmp{display:flex;flex-direction:column;gap:14px}
    .cmp .row{display:flex;flex-direction:column;gap:7px;font-size:19px;color:#475569}
    .cmp .bar{height:18px;border-radius:18px;transform-origin:left}
    .cap{font-size:17px;color:#94A3B8;letter-spacing:.04em;text-transform:uppercase}
    .foot{left:140px;right:140px;top:830px;border-top:1px solid #E2E8F0;padding-top:30px;display:flex;align-items:center;gap:20px;animation:${anim("fade", td - 0.4, 0.8)}}
    .foot i{width:6px;height:44px;border-radius:6px;background:${INDIGO};transform-origin:top;animation:${anim("grow", td - 0.2, 0.6)}}
    .foot span{font-size:32px;font-weight:600;color:${SLATE};animation:${anim("rise", td, 0.9)}}
  `);
  const tick = (txt, d) => `<div style="animation:${anim("rise", tb + d, 0.6)}"><span class="ok">${ICON.check}</span>${txt}</div>`;
  return page(`${c.html}
    ${col(0, ta, tb, `
      <div class="metric" style="color:${INDIGO}">Day 1</div>
      <p>Zero-integration spreadsheet launch saves months of setup.</p>
      <div class="viz">
        <div class="flow"><div class="pill" style="background:#EEF2FF;color:${INDIGO};animation:${anim("rise", ta + 1.2, 0.6)}">Spreadsheet</div>
          <div class="arrow" style="animation:${anim("grow", ta + 1.7, 0.7)}"></div>
          <div class="pill" style="background:#D1FAE5;color:${GREEN};animation:${anim("pop", ta + 2.3, 0.6)}">Live on Day 1</div></div>
        <div class="setup" style="animation:${anim("fade", T.at("a", "saves months"), 0.6)}"><span>Months of setup</span><div class="track"><div class="strike" style="animation:${anim("grow", T.at("a", "saves months") + 0.6, 0.6)}"></div></div></div>
      </div>`)}
    ${col(1, tb, tc, `
      <div class="metric" style="color:${GREEN}"><span data-count="100" data-at="${(tb + 0.2).toFixed(3)}" data-dur="1.6">0</span><small>%</small></div>
      <p>Explainable health deductions build instant CXO trust.</p>
      <div class="viz score">
        <svg viewBox="0 0 120 120" width="118" height="118"><circle cx="60" cy="60" r="48" fill="none" stroke="#F1F5F9" stroke-width="12"/>
          <circle class="r100" cx="60" cy="60" r="48" fill="none" stroke="#10B981" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="100" transform="rotate(-90 60 60)"/></svg>
        <div class="ticks">${tick("Every deduction shown", 1.2)}${tick("Every rule readable", 1.6)}${tick("No black box", 2.0)}</div>
      </div>`)}
    ${col(2, tc, td, `
      <div class="metric" style="color:${INDIGO}">Lean ROI</div>
      <p>Fraction of enterprise CS suite spend and admin overhead.</p>
      <div class="viz cmp">
        <div class="cap" style="animation:${anim("fade", tc + 0.8, 0.5)}">Spend &amp; admin overhead</div>
        <div class="row" style="animation:${anim("fade", tc + 1.0, 0.5)}">Enterprise CS suite<div class="bar" style="width:100%;background:#CBD5E1;animation:${anim("grow", tc + 1.1, 1.2)}"></div></div>
        <div class="row" style="animation:${anim("fade", T.at("c", "a fraction"), 0.5)}">Retentia<div class="bar" style="width:20%;background:${INDIGO};animation:${anim("grow", T.at("c", "a fraction") + 0.2, 0.9)}"></div></div>
      </div>`)}
    <div class="abs foot"><i></i><span>Free your CS leaders and CXOs from reactive firefighting to focus on core growth.</span></div>`, c.css);
}

// --- Slate cards: opening title, section cards (same layout as Module 1), outro
function slateHtml({ kind, num, title, from, to }) {
  const dots = `<div class="dots in d5"><i style="background:#10B981"></i><i style="background:#F59E0B"></i><i style="background:#EF4444"></i></div>`;
  const body = kind === "section"
    ? `<div class="logo in d1">${LOGO_SVG}</div>
       <div class="eyebrow in d2">Module ${MODULE.number} · ${MODULE.title}</div>
       <div class="num in d3">${num}</div>
       <div class="title in d4">${title}</div>
       <div class="in d5" style="display:flex;flex-direction:column;align-items:center"><div class="bar"><div class="fill"></div></div>
       <div class="step">Part ${Number(num)} of 3</div></div>`
    : `<div class="logo big in d1">${LOGO_SVG}</div>
       <div class="word in d2">Retentia</div>
       <div class="sub in d3">Lean Customer Success Early Warning</div>
       ${dots}
       <div class="eyebrow in d6" style="margin-top:46px">${kind === "open" ? `Module ${MODULE.number} · ${MODULE.title}` : "Early warning · Risk mitigation · Churn mitigation"}</div>`;
  const css = `
  .wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .glow{position:absolute;left:50%;top:44%;width:1100px;height:1100px;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(79,70,229,.16),rgba(79,70,229,0) 62%);animation:breathe 4s ease-in-out both}
  .logo{width:84px;height:84px;border-radius:18px;overflow:hidden;box-shadow:0 10px 40px rgba(79,70,229,.35)}
  .logo.big{width:124px;height:124px;border-radius:28px}
  .eyebrow{margin-top:30px;color:#94A3B8;font-size:20px;font-weight:600;letter-spacing:.22em;text-transform:uppercase}
  .num{margin-top:38px;color:#818CF8;font-size:30px;font-weight:600;letter-spacing:.18em}
  .title{margin-top:12px;color:#F8FAFC;font-size:64px;font-weight:600;letter-spacing:-.01em;text-align:center;max-width:1500px;line-height:1.15}
  .word{margin-top:34px;color:#F8FAFC;font-size:92px;font-weight:700;letter-spacing:-.02em}
  .sub{margin-top:8px;color:#C7D2FE;font-size:34px;font-weight:400;letter-spacing:.01em}
  .dots{margin-top:34px;display:flex;gap:14px}
  .dots i{width:14px;height:14px;border-radius:50%;display:block}
  .bar{margin-top:56px;width:520px;height:6px;border-radius:6px;background:#1E293B;overflow:hidden}
  .fill{height:100%;width:100%;background:linear-gradient(90deg,#6366F1,${INDIGO});border-radius:6px;transform-origin:left;animation:fillw 1.9s cubic-bezier(.4,0,.2,1) 1.0s both}
  @keyframes fillw{from{transform:scaleX(${(from ?? 0) / 100})}to{transform:scaleX(${(to ?? 0) / 100})}}
  .step{margin-top:16px;color:#64748B;font-size:18px;letter-spacing:.06em}
  .in{animation:rise .8s cubic-bezier(.2,.7,.2,1) both}
  .d1{animation-delay:.35s}.d2{animation-delay:.5s}.d3{animation-delay:.62s}.d4{animation-delay:.74s}.d5{animation-delay:.86s}.d6{animation-delay:1.0s}
  ${kind === "open" ? ".d1{animation-delay:.7s}.d2{animation-delay:1.0s}.d3{animation-delay:1.25s}.d5{animation-delay:1.5s}.d6{animation-delay:1.75s}" : ""}`;
  return page(`<div class="wrap"><div class="glow"></div>${body}</div>`, css, SLATE);
}

/** Render an HTML animation frame by frame (exact 30 fps clock, no dropped frames) straight into x264. */
async function renderClip(browserPage, html, seconds, out) {
  await browserPage.setContent(html, { waitUntil: "load" });
  await browserPage.evaluate(() => document.fonts.ready);
  const frames = Math.round(seconds * FPS);
  const enc = spawn(ffmpegPath, ["-hide_banner", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-", ...X264, "-an", out], { stdio: ["pipe", "ignore", "pipe"] });
  let err = ""; enc.stderr.on("data", (d) => { err = (err + d).slice(-4000); });
  const done = new Promise((res, rej) => enc.on("close", (code) => (code === 0 ? res() : rej(new Error(`encode ${out}: ${err}`)))));
  for (let f = 0; f < frames; f++) {
    await browserPage.evaluate((t) => window.setT(t), f / FPS);
    const buf = await browserPage.screenshot({ type: "png", animations: "allow", caret: "initial" });
    if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once("drain", r));
  }
  enc.stdin.end();
  await done;
}

async function renderSegments(clips) {
  const timings = Object.fromEntries(SCENES.map((sc) => [sc.id, sceneTiming(sc, clips)]));
  const specs = [
    { id: "open", kind: "open", seconds: OPEN_SECONDS, html: slateHtml({ kind: "open" }) },
    { id: "scene-1", kind: "scene", seconds: timings["scene-1"].len, html: scene1Html(SCENES[0], timings["scene-1"]) },
    { id: "card-02", kind: "card", seconds: CARD_SECONDS, html: slateHtml({ kind: "section", num: "02", title: SCENES[1].card, from: 33.3, to: 66.7 }) },
    { id: "scene-2", kind: "scene", seconds: timings["scene-2"].len, html: scene2Html(SCENES[1], timings["scene-2"]) },
    { id: "card-03", kind: "card", seconds: CARD_SECONDS, html: slateHtml({ kind: "section", num: "03", title: SCENES[2].card, from: 66.7, to: 100 }) },
    { id: "scene-3", kind: "scene", seconds: timings["scene-3"].len, html: scene3Html(SCENES[2], timings["scene-3"]) },
    { id: "outro", kind: "outro", seconds: OUTRO_SECONDS, html: slateHtml({ kind: "outro" }) },
  ];
  const only = process.env.SEGMENTS ? process.env.SEGMENTS.split(",") : null;
  const browser = await chromium.launch({ args: ["--force-color-profile=srgb", "--font-render-hinting=none"] });
  try {
    const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const issues = [];
    p.on("console", (m) => { if (m.type() === "error") issues.push(m.text()); });
    p.on("pageerror", (e) => issues.push(String(e)));
    for (const sp of specs) {
      fs.writeFileSync(path.join(DIR.work, `${sp.id}.html`), sp.html);
      if (only && !only.includes(sp.id)) continue;
      const t0 = Date.now();
      await renderClip(p, sp.html, sp.seconds, path.join(DIR.segments, `${sp.id}.mp4`));
      log(`  ${sp.id}: ${sp.seconds.toFixed(1)} s rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    fs.writeFileSync(path.join(DIR.qa, "browser-issues.json"), JSON.stringify(issues, null, 2));
    if (issues.length) log("Browser issues:", issues);
  } finally { await browser.close(); }
  // scene cue sheets (beat start inside each scene) for the mix and for the readable script
  for (const sc of SCENES) fs.writeFileSync(path.join(DIR.segments, `${sc.id}.cues.json`), JSON.stringify({ len: timings[sc.id].len, cues: timings[sc.id].cues }, null, 2));
  return specs;
}

// ------------------------------------------------------------------ 3. assemble: picture, voice, music
function findMusic() {
  const docs = path.join(APP, "docs");
  const f = fs.readdirSync(docs).find((n) => /^paulyudin-business-508964\.(mp3|wav|m4a)$/i.test(n));
  if (!f) throw new Error("Background music paulyudin-business-508964.(mp3|wav|m4a) not found in docs/");
  return path.join(docs, f);
}
function loudnormArgs(input, target) {
  const probe = ffmpeg(["-i", input, "-af", `loudnorm=I=${target}:TP=-2:LRA=11:print_format=json`, "-f", "null", "-"]);
  const j = JSON.parse(probe.slice(probe.lastIndexOf("{"), probe.lastIndexOf("}") + 1));
  return `loudnorm=I=${target}:TP=-2:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
}

function assemble() {
  const order = ["open", "scene-1", "card-02", "scene-2", "card-03", "scene-3", "outro"];
  const segs = order.map((id) => ({ id, kind: id.startsWith("scene") ? "scene" : id.startsWith("card") ? "card" : id, file: path.join(DIR.segments, `${id}.mp4`) }));
  const blank = path.join(DIR.work, "blank.mp4");
  ffmpeg(["-f", "lavfi", "-i", `color=c=${SLATE}:s=${W}x${H}:r=${FPS}:d=${BLANK_SECONDS + OUTRO_XFADE}`, ...X264, blank]);
  segs.push({ id: "blank", kind: "blank", file: blank });
  for (const sg of segs) sg.dur = duration(sg.file);

  let t = 0;
  for (let i = 0; i < segs.length; i++) {
    segs[i].start = t;
    const x = i + 1 < segs.length ? (segs[i + 1].kind === "blank" ? OUTRO_XFADE : XFADE) : 0;
    segs[i].xOut = x;
    t += segs[i].dur - x;
  }
  const total = t;
  log(`Timeline ${total.toFixed(1)} s (${segs.map((x) => `${x.id}:${x.dur.toFixed(1)}`).join(" ")})`);

  // picture: cross-dissolves, plus a 0.8 s fade up from the slate at the very start
  const vf = [];
  let last = "[0:v]", acc = segs[0].dur;
  for (let i = 1; i < segs.length; i++) {
    const x = segs[i - 1].xOut, off = acc - x;
    vf.push(`${last}[${i}:v]xfade=transition=fade:duration=${x}:offset=${off.toFixed(3)}[v${i}]`);
    last = `[v${i}]`; acc = off + segs[i].dur;
  }
  const picture = path.join(DIR.work, "picture.mp4");
  fs.writeFileSync(path.join(DIR.work, "video-filter.txt"), vf.join(";\n"));
  log("Joining segments…");
  ffmpeg([...segs.flatMap((x) => ["-i", x.file]), "-filter_complex_script", path.join(DIR.work, "video-filter.txt"), "-map", last, ...X264, "-an", picture]);

  // voice: every beat at its absolute time, normalised to VOICE_LUFS
  const cues = [];
  for (const sg of segs.filter((x) => x.kind === "scene")) {
    const meta = JSON.parse(fs.readFileSync(path.join(DIR.segments, `${sg.id}.cues.json`), "utf8"));
    for (const c of meta.cues) cues.push({ ...c, abs: sg.start + c.at, speechAbs: sg.start + c.speechAt, file: path.join(DIR.audio, `${c.id}.mp3`) });
  }
  const voiceRaw = path.join(DIR.work, "voice-raw.wav"), voiceTrack = path.join(DIR.work, "voice.wav");
  const af = cues.map((c, i) => `[${i}:a]aresample=48000,adelay=${Math.round(c.abs * 1000)}:all=1[a${i}]`);
  af.push(`${cues.map((_, i) => `[a${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,apad,atrim=0:${total.toFixed(3)}[out]`);
  fs.writeFileSync(path.join(DIR.work, "voice-filter.txt"), af.join(";\n"));
  ffmpeg([...cues.flatMap((c) => ["-i", c.file]), "-filter_complex_script", path.join(DIR.work, "voice-filter.txt"), "-map", "[out]", "-ac", "1", "-ar", "48000", voiceRaw]);
  ffmpeg(["-i", voiceRaw, "-af", `highpass=f=70,${loudnormArgs(voiceRaw, VOICE_LUFS)},aresample=48000`, "-ac", "1", "-ar", "48000", voiceTrack]);

  // music: trim edge silence, loop with 3 s crossfades, normalise, then ride the volume envelope
  const clean = path.join(DIR.work, "music-clean.wav");
  ffmpeg(["-i", findMusic(), "-af", "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,dynaudnorm=f=500:g=31:m=6", "-ar", "48000", "-ac", "2", clean]);
  const mLen = duration(clean), XF = 3;
  const OFF = Number(process.env.MUSIC_OFFSET ?? 10); // start 10 s into the track so its quiet break falls under narration, not a card
  const copies = Math.max(1, Math.ceil((total + OFF + 2) / (mLen - XF)));
  const loopF = [];
  let ml = "[0:a]";
  for (let i = 1; i < copies; i++) { loopF.push(`${ml}[${i}:a]acrossfade=d=${XF}:c1=tri:c2=tri[m${i}]`); ml = `[m${i}]`; }
  const looped = path.join(DIR.work, "music-loop.wav");
  ffmpeg([...Array.from({ length: copies }, () => ["-i", clean]).flat(), "-filter_complex", (loopF.length ? loopF.join(";") + ";" : "") + `${ml}atrim=${OFF}:${(OFF + total + 1).toFixed(3)},asetpts=PTS-STARTPTS[o]`, "-map", "[o]", looped]);
  const musicNorm = path.join(DIR.work, "music-norm.wav");
  ffmpeg(["-i", looped, "-af", loudnormArgs(looped, MUSIC_LUFS), "-ar", "48000", "-ac", "2", musicNorm]);

  // envelope: swelled on the opening card, both section cards and the outro; ducked while anyone speaks;
  // faded to silence exactly where the final blank slate begins
  const F = 0.9;
  const open = segs[0], outro = segs.find((x) => x.kind === "outro"), blankStart = total - BLANK_SECONDS;
  const windows = segs.filter((x) => x.kind === "card").map((x) => [x.start - 0.3, x.start + x.dur - 0.4]);
  const win = (a, b) => `min(clip((t-${a.toFixed(3)})/${F},0,1),clip((${b.toFixed(3)}-t)/${F},0,1))`;
  // the track has a quieter break; measure the music under each swell and trim that swell's gain so every
  // swell lands at the same loudness (a 70% swell on the loudest one, others matched, never above 100%)
  const swells = [
    { id: "open", shape: `clip((${(open.dur - 0.4).toFixed(3)}-t)/${F},0,1)`, a: 0.4, b: open.dur - 1.0 },
    ...windows.map(([a, b], i) => ({ id: `card-0${i + 2}`, shape: win(a, b), a: a + F, b: b - F })),
    { id: "outro", shape: `clip((t-${(outro.start - 0.3).toFixed(3)})/${F},0,1)`, a: outro.start + 0.6, b: blankStart - 2.4 },
  ];
  for (const w of swells) w.levelDb = vol(musicNorm, w.a, Math.max(w.a + 0.5, w.b)).mean;
  const ref = Math.max(...swells.map((w) => w.levelDb));
  for (const w of swells) w.gain = Math.min(1, MUSIC_SWELL * 10 ** ((ref - w.levelDb) / 20));
  const swell = swells.map((w) => `${(w.gain - MUSIC_DUCK).toFixed(4)}*${w.shape}`).join("+");
  const FADE_OUT = 2.4;
  const env = `(${MUSIC_DUCK}+${swell})*clip(t/1.2,0,1)*clip((${blankStart.toFixed(3)}-t)/${FADE_OUT},0,1)`;
  fs.writeFileSync(path.join(DIR.qa, "music-envelope.json"), JSON.stringify({ duck: MUSIC_DUCK, swell: MUSIC_SWELL, ramp: F, swells: swells.map(({ shape, ...w }) => w), silentFrom: blankStart, expression: env }, null, 2));
  const musicTrack = path.join(DIR.work, "music.wav");
  ffmpeg(["-i", musicNorm, "-af", `volume=eval=frame:volume='${env}',atrim=0:${total.toFixed(3)}`, "-ar", "48000", "-ac", "2", musicTrack]);

  log("Mixing and encoding module-00-intro.mp4…");
  ffmpeg(["-i", picture, "-i", voiceTrack, "-i", musicTrack,
    "-filter_complex", "[1:a]pan=stereo|c0=0.7071*c0|c1=0.7071*c0[v];[v][2:a]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.89:level=false[a]",
    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", total.toFixed(3), OUT]);

  const timeline = segs.map((x) => ({ kind: x.kind, id: x.id, start: +x.start.toFixed(2), end: +(x.start + x.dur).toFixed(2) }));
  fs.writeFileSync(path.join(DIR.qa, "timeline.json"), JSON.stringify({ total: +total.toFixed(2), segments: timeline, cues: cues.map((c) => ({ id: c.id, start: +c.speechAbs.toFixed(2), end: +(c.speechAbs + c.speech).toFixed(2) })) }, null, 2));
  writeScript(cues);
  return { total, segs, cues, voiceTrack, musicTrack };
}

function writeScript(cues) {
  const mmss = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  const lines = [`# Module 0 · ${MODULE.title}: narration`, "",
    "Source deck: `docs/Retentia_ Lean Customer Success Early Warning.pptx` (3 slides). Voice: `" + VOICE + "`, rate " + RATE + ".",
    "Times are when each line starts in `module-00-intro.mp4`. The opening card, section cards and outro carry music only.", ""];
  for (const sc of SCENES) {
    lines.push(`## ${sc.eyebrow}: ${sc.title}`, "");
    for (const c of cues.filter((x) => x.id.startsWith(sc.id + "-"))) lines.push(`**${mmss(c.speechAbs)}** ${c.text}`, "");
  }
  fs.writeFileSync(path.join(HERE, "narration-script.md"), lines.join("\n"));
}

// ------------------------------------------------------------------ 4. checks
function ebur(file, extra = []) {
  const e = ffmpeg(["-i", file, ...extra, "-af", "ebur128=peak=true", "-f", "null", "-"]);
  const sm = e.slice(e.lastIndexOf("Summary:"));
  const num = (re) => Number(re.exec(sm)?.[1]);
  return { I: num(/I:\s+(-?[\d.]+) LUFS/), LRA: num(/LRA:\s+(-?[\d.]+) LU/), peak: num(/Peak:\s+(-?[\d.]+) dBFS/) };
}
function vol(file, from, to) {
  const e = ffmpeg(["-ss", from.toFixed(2), "-t", (to - from).toFixed(2), "-i", file, "-af", "volumedetect", "-f", "null", "-"]);
  return { mean: Number(/mean_volume: (-?[\d.inf]+) dB/.exec(e)?.[1]), max: Number(/max_volume: (-?[\d.inf]+) dB/.exec(e)?.[1]) };
}
function verify({ total, segs, cues, voiceTrack, musicTrack }) {
  const info = spawnSync(ffmpegPath, ["-hide_banner", "-i", OUT], { encoding: "utf8" }).stderr;
  const avg = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  const qa = {
    file: OUT, sizeMB: +(fs.statSync(OUT).size / 1048576).toFixed(1), duration: +duration(OUT).toFixed(2),
    video: /Video: ([^\n]+)/.exec(info)?.[1]?.trim(), audio: /Audio: ([^\n]+)/.exec(info)?.[1]?.trim(),
    loudness: { final: ebur(OUT), voiceStem: ebur(voiceTrack), musicStem: ebur(musicTrack) },
  };
  // music stem level: under every narration line vs on the opening, the cards and the outro (volumedetect, dB)
  const under = cues.map((c) => vol(musicTrack, c.speechAbs + 0.3, c.speechAbs + Math.min(4, c.speech)).mean);
  const swellAt = segs.filter((x) => ["open", "card", "outro"].includes(x.kind)).map((x) => {
    const a = x.kind === "open" ? 1.4 : x.start + 0.9, b = x.kind === "outro" ? x.start + 1.8 : x.start + x.dur - 1.4;
    return { id: x.id, ...vol(musicTrack, a, b) };
  });
  const voiceMean = cues.map((c) => vol(voiceTrack, c.speechAbs, c.speechAbs + c.speech).mean);
  qa.music = {
    underVoiceMeanDb: avg(under), swellMeanDb: avg(swellAt.map((x) => x.mean)), swellBySegment: swellAt,
    voiceMeanDb: avg(voiceMean), voiceAboveMusicDb: +(avg(voiceMean) - avg(under)).toFixed(1),
    swellOverDuckDb: +(avg(swellAt.map((x) => x.mean)) - avg(under)).toFixed(1),
  };
  const tail = vol(OUT, total - BLANK_SECONDS + 0.05, total - 0.05);
  qa.finalBlankSlate = { from: +(total - BLANK_SECONDS).toFixed(2), maxVolumeDb: tail.max, meanVolumeDb: tail.mean };

  const framesDir = path.join(DIR.qa, "frames");
  fs.rmSync(framesDir, { recursive: true, force: true }); fs.mkdirSync(framesDir, { recursive: true });
  const shots = [];
  for (const sg of segs) {
    const pts = sg.kind === "scene" ? [0.12, 0.35, 0.6, 0.85, 0.97] : sg.kind === "blank" ? [0.85] : [0.7];
    pts.forEach((k, j) => shots.push({ t: sg.start + sg.dur * k, name: `${String(shots.length + 1).padStart(2, "0")}-${sg.id}-${j + 1}` }));
  }
  for (const sh of shots) ffmpeg(["-ss", sh.t.toFixed(2), "-i", OUT, "-frames:v", "1", "-q:v", "2", path.join(framesDir, `${sh.name}.jpg`)]);
  qa.frames = shots.map((sh) => ({ ...sh, t: +sh.t.toFixed(2) }));
  fs.writeFileSync(path.join(DIR.qa, "qa-report.json"), JSON.stringify(qa, null, 2));
  log(JSON.stringify({ ...qa, frames: qa.frames.length }, null, 2));
}

// ------------------------------------------------------------------ main
(async () => {
  const mode = process.env.ONLY;
  const clips = await voice();
  if (mode === "voice") {
    for (const sc of SCENES) { const T = sceneTiming(sc, clips); log(`${sc.id}: ${T.len.toFixed(1)} s`, T.cues.map((c) => `${c.key}=${c.speech.toFixed(1)}`).join(" ")); }
    return;
  }
  if (mode !== "assemble") await renderSegments(clips);
  else for (const sc of SCENES) fs.writeFileSync(path.join(DIR.segments, `${sc.id}.cues.json`), JSON.stringify({ len: sceneTiming(sc, clips).len, cues: sceneTiming(sc, clips).cues }, null, 2));
  const mix = assemble();
  verify(mix);
  fs.rmSync(DIR.work, { recursive: true, force: true });
  log(`Done: ${OUT}`);
})().catch((e) => { console.error(e); process.exit(1); });
