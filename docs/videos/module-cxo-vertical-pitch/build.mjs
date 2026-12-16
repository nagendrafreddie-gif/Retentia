// Retentia · CXO & Head of Customer Success vertical pitch (9:16, 1080x1920, 30 fps).
//   1. reads the voice clips + word timings made by voice.mjs (en-US-JennyNeural, -9%, same as Module 1)
//   2. lays every beat on a timeline (scene changes, chips, scrolls and taps keyed to the spoken words)
//   3. draws each frame with stage.html in Chromium (deterministic render(t), no screen recording) and pipes the
//      frames to x264
//   4. mixes voice + ducked music, muxes, and makes a <14 MB WhatsApp copy
//   5. writes QA frames, a timeline and a loudness / size report
// Prereqs: node voice.mjs (audio/) and node capture.mjs (captures/) have been run.
// Usage (from retentia/): node docs/videos/module-cxo-vertical-pitch/build.mjs
//   PREVIEW="3.5,20,40"  only writes still frames at those times to .work/preview (fast layout check)
//   ONLY=audio           re-mix audio and re-mux without redrawing the picture
import { chromium } from "playwright";
import ffmpegPath from "ffmpeg-static";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { BEATS, captionKey } from "./narration.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, "../../..");
const W = 1080, H = 1920, FPS = 30;
const WORK = path.join(HERE, ".work"), QA = path.join(HERE, "qa"), AUDIO = path.join(HERE, "audio");
let OUT = path.join(HERE, "retentia-cxo-pitch-9x16.mp4");
const OUT_WA = path.join(HERE, "retentia-cxo-pitch-9x16-whatsapp.mp4");
const WA_LIMIT_MB = 14, WA_TARGET_MB = 12.8;
for (const d of [WORK, QA]) fs.mkdirSync(d, { recursive: true });
const log = (...a) => console.log(`[cxo ${new Date().toISOString().slice(11, 19)}]`, ...a);

function ffmpeg(args) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-y", ...args], { encoding: "utf8", maxBuffer: 256 << 20 });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${args.join(" ").slice(0, 500)}\n${r.stderr.slice(-2500)}`);
  return r.stderr;
}
function duration(file) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-i", file, "-f", "null", "-"], { encoding: "utf8", maxBuffer: 256 << 20 });
  const all = [...r.stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)];
  const t = all[all.length - 1];
  return +t[1] * 3600 + +t[2] * 60 + +t[3];
}

// ------------------------------------------------------------------ 1. words: display words with spoken times
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9%]/g, "");
function beatWords(b) {
  const meta = JSON.parse(fs.readFileSync(path.join(AUDIO, `${b.id}.words.json`), "utf8")).Metadata
    .filter((m) => m.Type === "WordBoundary").map((m) => ({ text: m.Data.text.Text, t: m.Data.Offset / 1e7, end: (m.Data.Offset + m.Data.Duration) / 1e7 }));
  const display = b.text.split(/\s+/);
  // match each caption word to the next spoken word that starts the same way (the spoken text has phonetic
  // spellings and extra pauses, so the two lists differ); words with no match (a dash) are placed in between
  const nb = meta.map((m) => m.text.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const same = (k, s) => k === s || (s.startsWith(k) && (k.length >= 3 || /^\d+$/.test(k))) || (k.startsWith(s) && s.length >= 3);
  let cur = 0;
  const words = display.map((w) => {
    const k = captionKey(w);
    if (!k) return { w, t: null };
    for (let j = cur; j < Math.min(nb.length, cur + 14); j++) if (same(k, nb[j])) { cur = j + 1; return { w, t: meta[j].t }; }
    return { w, t: null };
  });
  for (let k = 0; k < words.length; k++) {
    if (words[k].t != null) continue;
    const prev = words.slice(0, k).reverse().find((x) => x.t != null), next = words.slice(k + 1).find((x) => x.t != null);
    words[k].t = prev && next ? (prev.t + next.t) / 2 : prev ? prev.t + 0.3 : next ? Math.max(0, next.t - 0.3) : 0;
    if (!/[—–-]/.test(words[k].w)) console.warn(`  caption word "${words[k].w}" in ${b.id} has no spoken match; timed by its neighbours`);
  }
  const last = meta[meta.length - 1];
  return { words, speechEnd: last.end, file: path.join(AUDIO, `${b.id}.mp3`), dur: duration(path.join(AUDIO, `${b.id}.mp3`)) };
}

// ------------------------------------------------------------------ 2. timeline
const SCENE_OF = { hook: "hook", launch: "launch", promise: "promise", glance: "glance", pipeline: "pipeline", explain: "explain",
  rules: "rules", data: "data", digest: "digest", visibility: "visibility", outro: "outro" };
const GAP = 0.85, SCENE_GAP = 1.1, FIRST_VO = 0.3, END_HOLD = 2.6;

function timeline() {
  const beats = {}; let t = FIRST_VO, prev = null;
  for (const b of BEATS) {
    const w = beatWords(b);
    if (prev) t = prev.start + prev.speechEnd + (SCENE_OF[b.id] !== SCENE_OF[prev.id] ? SCENE_GAP : GAP);
    beats[b.id] = { id: b.id, start: +t.toFixed(3), ...w, abs: w.words.map((x) => ({ w: x.w, t: +(t + x.t).toFixed(3) })) };
    prev = beats[b.id];
  }
  const last = beats.outro;
  const total = +(last.start + last.speechEnd + END_HOLD).toFixed(3);

  // word lookups (absolute time of the nth display word that starts with `s`)
  const wt = (id, s, nth = 1) => {
    const hits = beats[id].abs.filter((x) => norm(x.w).startsWith(norm(s)));
    if (!hits[nth - 1]) throw new Error(`word "${s}" not found in beat ${id}`);
    return hits[nth - 1].t;
  };
  const caps = JSON.parse(fs.readFileSync(path.join(HERE, "captures", "boxes.json"), "utf8"));

  // scene windows: a scene starts a little before its first word and ends where the next one starts
  const order = ["hook", "launch", "promise", "glance", "pipeline", "explain", "rules", "data", "digest", "visibility", "outro"];
  const S = {};
  order.forEach((id, i) => { S[id] = { id, start: i === 0 ? 0 : +(beats[id].start - 0.3).toFixed(3) }; });
  order.forEach((id, i) => { S[id].end = i < order.length - 1 ? S[order[i + 1]].start : total; });

  const L = 40, R = 740; // chip columns (left / right of the phone)
  const B = (id) => beats[id].start;
  S.launch.marks = { retentia: wt("launch", "Retentia"), lean: wt("launch", "lean") };
  S.promise.marks = { q1: wt("promise", "which"), q2: wt("promise", "why"), q3: wt("promise", "what") };
  S.outro.marks = { from: wt("outro", "from"), tag: wt("outro", "Early"), watch: wt("outro", "Watch"), url: wt("outro", "pilotopsai.co/"), reach: wt("outro", "reach") };

  const one = (name, scroll = [{ t: 0, y: 0 }]) => ({ t: -1, name, scroll });
  Object.assign(S.glance, {
    head: { eyebrow: "Portfolio at a glance", title: "Your whole book,<br>on one screen" },
    pages: { phoneA: [one("dashboard")] },
    highlights: { phoneA: [{ page: "dashboard", ...box(caps.dashboard.marks.kpis), t: wt("glance", "7"), until: S.glance.end - 0.1 }] },
    chips: [
      { value: "7", label: "accounts in view", x: L, y: 560, t: wt("glance", "7") },
      { value: "64", label: "average health score", x: R, y: 790, t: wt("glance", "64") },
      { value: "3", tone: "red", label: "renewals at risk in 90 days", x: L, y: 1030, t: wt("glance", "3") },
    ],
  });
  Object.assign(S.pipeline, {
    head: { eyebrow: "Where risk sits", title: "Risk by unit, date<br>&amp; warning sign" },
    pages: { phoneA: [one("dashboard", [{ t: 0, y: 0 }, { t: B("pipeline"), y: 816, d: 1.1 }, { t: wt("pipeline", "renewal"), y: 1088, d: 1.0 }, { t: wt("pipeline", "top"), y: 1515, d: 1.0 }])] },
    chips: [
      { label: "By business unit", x: L, y: 560, t: wt("pipeline", "business") },
      { label: "By renewal date", x: R, y: 800, t: wt("pipeline", "renewal") },
      { label: "By top warning sign", x: L, y: 1040, t: wt("pipeline", "top") },
    ],
  });
  const tapAt = B("explain") + 0.75, openAt = tapAt + 0.55;
  const bf = caps.accounts.marks.bluefin;
  Object.assign(S.explain, {
    head: { eyebrow: "Explainable scores", title: "Every point,<br>explained" },
    pages: { phoneA: [one("dashboard", [{ t: 0, y: 1515 }]), { t: B("explain") - 0.1, name: "accounts", scroll: [{ t: 0, y: 0 }] },
      { t: openAt, name: "account-bluefin", scroll: [{ t: 0, y: 0 }, { t: wt("explain", "Every"), y: 240, d: 1.2 }] }] },
    taps: { phoneA: [{ t: tapAt, page: "accounts", x: bf.x + bf.w / 2, y: bf.y + bf.h / 2 }] },
    highlights: { phoneA: [{ page: "account-bluefin", x: 28, y: 352, w: 334, h: 112, t: wt("explain", "plain"), until: S.explain.end - 0.1 }] },
    chips: [
      { value: "100", tone: "ind", label: "every account starts here", x: R, y: 560, t: wt("explain", "Every") },
      { value: "−30", tone: "red", label: "renewal in 90 days, weak adoption", x: L, y: 820, t: wt("explain", "renewal") },
      { value: "Red", tone: "red", label: "final score 0, no guesswork", x: R, y: 1080, t: wt("explain", "weak") },
    ],
  });
  Object.assign(S.rules, {
    head: { eyebrow: "No-code health rules", title: "Plain IF / AND / OR,<br>on your metrics" },
    pages: { phoneA: [one("account-bluefin", [{ t: 0, y: 240 }]), { t: B("rules") - 0.1, name: "rules", scroll: [{ t: 0, y: 0 }, { t: wt("rules", "visually"), y: 160, d: 1.2 }] }] },
    highlights: { phoneA: [{ page: "rules", x: 42, y: 545, w: 306, h: 160, t: wt("rules", "IF"), until: S.rules.end - 0.1 }] },
    chips: [
      { label: "IF · AND · OR", x: R, y: 600, t: wt("rules", "IF") },
      { label: "Your own metrics", x: L, y: 860, t: wt("rules", "metrics") },
      { label: "No consultants. No months of setup.", x: R, y: 1100, t: wt("rules", "consultants") },
    ],
  });
  Object.assign(S.data, {
    head: { eyebrow: "Spreadsheet in", title: "Scored the moment<br>it lands" },
    pages: { phoneA: [one("rules", [{ t: 0, y: 160 }]), { t: B("data") - 0.1, name: "import", scroll: [{ t: 0, y: 0 }, { t: B("data") + 1.6, y: 300, d: 1.4 }] },
      { t: wt("data", "Every"), name: "accounts", scroll: [{ t: 0, y: 0 }] }] },
    highlights: { phoneA: [{ page: "accounts", x: 16, y: 496, w: 358, h: 362, t: wt("data", "sorted"), until: S.data.end - 0.1 }] },
    chips: [
      { value: "Excel", tone: "green", label: "or CSV: the files you already keep", x: L, y: 560, t: wt("data", "spreadsheets") },
      { label: "Columns matched for you", x: R, y: 810, t: wt("data", "keep") },
      { value: "Instant", tone: "ind", label: "scored and sorted by risk", x: L, y: 1060, t: wt("data", "scored") },
    ],
  });
  Object.assign(S.digest, {
    head: { eyebrow: "Digest & action report", title: "Your action list,<br>on your schedule" },
    pages: { phoneA: [one("accounts"), { t: B("digest") - 0.1, name: "digest", scroll: [{ t: 0, y: 0 }, { t: wt("digest", "renewals"), y: 1260, d: 1.3 }] }] },
    highlights: { phoneA: [{ page: "digest", x: 16, y: 210, w: 358, h: 174, t: wt("digest", "turned"), until: wt("digest", "renewals") }] },
    chips: [
      { label: "Daily, weekly or monthly: you choose", x: R, y: 560, t: B("digest") + 0.3 },
      { value: "4", tone: "red", label: "accounts Red or Amber", x: L, y: 820, t: wt("digest", "turned") },
      { label: "Export to Excel in one tap", x: R, y: 1080, t: wt("digest", "Excel") },
    ],
  });
  const kpi1 = { x: 16, y: 283, w: 171, h: 105 };
  Object.assign(S.visibility, {
    head: { eyebrow: "Role-based visibility", title: "Everyone sees<br>their part" },
    place: { phoneA: { x: 80, y: 540, s: 0.8, from: { x: 306, y: 404, s: 1 } }, phoneB: { x: 626, y: 540, s: 0.8, t: wt("visibility", "each"), out: S.visibility.end - 0.25 } },
    pages: { phoneA: [one("digest", [{ t: 0, y: 1260 }]), { t: B("visibility") - 0.1, name: "dashboard", scroll: [{ t: 0, y: 0 }] }], phoneB: [one("dashboard-csm")] },
    highlights: { phoneA: [{ page: "dashboard", ...kpi1, t: wt("visibility", "leaders"), until: S.visibility.end - 0.1 }], phoneB: [{ page: "dashboard-csm", ...kpi1, t: wt("visibility", "each") + 0.4, until: S.visibility.end - 0.1 }] },
    labels: [
      { title: "Head of Customer Success", sub: "full roll-up · all 7 accounts", x: 40, w: 454, y: 430, t: wt("visibility", "leaders") },
      { title: "CSM", sub: "own book · 3 accounts", x: 586, w: 454, y: 430, t: wt("visibility", "each") },
    ],
  });

  // captions: pages of max 2 lines, max 5 words (6 if short) and ~24 characters per line; never across a sentence end
  // closing card: the live pilotopsai.co/products/retentia page in the phone, hero first, then scrolled to the demo videos
  const site = caps["site-full"];
  Object.assign(S.outro, {
    place: { phoneA: { x: 64, y: 500, s: 0.78, from: { x: 80, y: 540, s: 0.8 } } },
    pages: { phoneA: [one("dashboard"), { t: B("outro") - 0.1, name: "site-full", fixed: { name: "retentia-live-demos-mobile", h: site.headerH },
      scroll: [{ t: 0, y: 0 }, { t: S.outro.marks.watch - 0.9, y: site.demoScroll, d: 1.8 }] }] },
  });
  const captions = [];
  for (const b of Object.values(beats)) {
    if (b.id === "hook") continue; // the hook card already shows these exact words, large
    // split into sentences, then each sentence into balanced lines (<= 6 words, ~22 chars), then pair lines into pages
    const sentences = []; let cur = [];
    for (const x of b.abs) {
      if (/^[—–]$/.test(x.w)) { if (cur.length) sentences.push(cur); cur = []; continue; }          // a dash: break, not shown
      if (x.w.length > 20) { if (cur.length) sentences.push(cur); sentences.push([x]); cur = []; continue; } // URL alone
      cur.push(x); if (/[.?!:]$/.test(x.w)) { sentences.push(cur); cur = []; }
    }
    if (cur.length) sentences.push(cur);
    const txt = (l) => l.map((x) => x.w).join(" ");
    const pages = [];
    for (const s of sentences) {
      const n = Math.max(Math.ceil(txt(s).length / 22), Math.ceil(s.length / 6), 1);
      const target = txt(s).length / n;
      const lines = []; let line = [];
      s.forEach((x, i) => {
        line.push(x);
        const left = s.length - i - 1, linesLeft = n - lines.length - 1;
        const long = txt(line).length >= target - 3 || line.length >= 6;
        const clause = /[,;]$/.test(x.w) && txt(line).length >= target * 0.6;
        if (linesLeft > 0 && left >= linesLeft && (long || clause)) { lines.push(line); line = []; }
      });
      if (line.length) lines.push(line);
      for (let i = 0; i < lines.length; i += 2) pages.push(lines.slice(i, i + 2));
    }
    pages.forEach((p, i) => {
      const start = p[0][0].t - 0.05;
      const end = i < pages.length - 1 ? pages[i + 1][0][0].t - 0.05 : b.start + b.speechEnd + 0.35;
      captions.push({ start: +start.toFixed(3), end: +end.toFixed(3), lines: p, navy: b.id === "launch" });
    });
  }
  const scenes = order.map((id) => S[id]);
  return { total, beats, scenes, captions, captures: Object.fromEntries(Object.entries(caps).map(([k, v]) => [k, { height: v.height }])) };
}
function box(b) { return { x: b.x, y: b.y, w: b.w, h: b.h }; }

// ------------------------------------------------------------------ 3. picture
async function openStage(TL) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(pathToFileURL(path.join(HERE, "stage.html")).href);
  await page.evaluate((tl) => window.setup(tl), TL);
  await page.waitForTimeout(300);
  return { browser, page, errors };
}
async function picture(TL) {
  const { browser, page, errors } = await openStage(TL);
  const frames = Math.round(TL.total * FPS);
  const video = path.join(WORK, "picture.mp4");
  const ff = spawn(ffmpegPath, ["-hide_banner", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-level", "4.2", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-g", "60", "-an", video], { stdio: ["pipe", "ignore", "pipe"] });
  let ffErr = ""; ff.stderr.on("data", (d) => (ffErr = (ffErr + d).slice(-4000)));
  const done = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error("x264 failed\n" + ffErr)))));
  const t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.render(t), f / FPS);
    const buf = await page.screenshot({ type: "jpeg", quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (f % 300 === 0) log(`  frame ${f}/${frames} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  ff.stdin.end(); await done; await browser.close();
  if (errors.length) log("stage errors:", errors);
  fs.writeFileSync(path.join(QA, "stage-errors.json"), JSON.stringify(errors, null, 2));
  return video;
}
async function preview(TL, times) {
  const { browser, page, errors } = await openStage(TL);
  const dir = path.join(WORK, "preview"); fs.mkdirSync(dir, { recursive: true });
  for (const t of times) {
    await page.evaluate((t) => window.render(t), t);
    await page.screenshot({ path: path.join(dir, `t-${t.toFixed(2)}.png`) });
  }
  await browser.close();
  log(`preview stills in ${dir}`, errors.length ? errors : "");
}

// ------------------------------------------------------------------ 4. sound
function loudnormArgs(input, target) {
  const e = ffmpeg(["-i", input, "-af", `loudnorm=I=${target}:TP=-2:LRA=11:print_format=json`, "-f", "null", "-"]);
  const j = JSON.parse(e.slice(e.lastIndexOf("{"), e.lastIndexOf("}") + 1));
  return `loudnorm=I=${target}:TP=-2:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
}
function sound(TL) {
  const beats = Object.values(TL.beats);
  const f = beats.map((b, i) => `[${i}:a]aresample=48000,adelay=${Math.round(b.start * 1000)}:all=1[v${i}]`);
  f.push(`${beats.map((_, i) => `[v${i}]`).join("")}amix=inputs=${beats.length}:normalize=0:duration=longest,apad,atrim=0:${TL.total}[out]`);
  const voiceRaw = path.join(WORK, "voice-raw.wav"), voice = path.join(WORK, "voice.wav");
  ffmpeg([...beats.flatMap((b) => ["-i", b.file]), "-filter_complex", f.join(";"), "-map", "[out]", "-ac", "1", "-ar", "48000", voiceRaw]);
  ffmpeg(["-i", voiceRaw, "-af", `highpass=f=70,${loudnormArgs(voiceRaw, -16)},aresample=48000`, "-ac", "1", "-ar", "48000", voice]);

  // music: same bed as the modules, trimmed of edge silence, normalised, ducked under the voice, lifted for the outro tail
  const src = path.join(APP, "docs", "paulyudin-business-508964.mp3");
  const clean = path.join(WORK, "music-clean.wav"), norm = path.join(WORK, "music-norm.wav"), music = path.join(WORK, "music.wav");
  ffmpeg(["-stream_loop", "1", "-i", src, "-af", `silenceremove=start_periods=1:start_threshold=-50dB,atrim=0:${TL.total + 1}`, "-ar", "48000", "-ac", "2", clean]);
  ffmpeg(["-i", clean, "-af", loudnormArgs(clean, -17), "-ar", "48000", "-ac", "2", norm]);
  const lastWord = TL.beats.outro.start + TL.beats.outro.speechEnd;
  const DUCK = 0.11, LIFT = 0.42;
  const env = `if(lt(t,0.25),${DUCK}*t/0.25,if(lt(t,${lastWord.toFixed(2)}),${DUCK},if(lt(t,${(lastWord + 0.6).toFixed(2)}),${DUCK}+(${LIFT}-${DUCK})*(t-${lastWord.toFixed(2)})/0.6,${LIFT}*max(0,(${TL.total.toFixed(2)}-t)/${(TL.total - lastWord - 0.6).toFixed(2)}))))`;
  ffmpeg(["-i", norm, "-af", `volume=eval=frame:volume='${env}',atrim=0:${TL.total}`, "-ar", "48000", "-ac", "2", music]);
  const mix = path.join(WORK, "mix.wav");
  ffmpeg(["-i", voice, "-i", music, "-filter_complex", "[0:a]pan=stereo|c0=c0|c1=c0[v];[v][1:a]amix=inputs=2:normalize=0,alimiter=limit=0.89[m]", "-map", "[m]", "-ar", "48000", mix]);
  const final = path.join(WORK, "final-audio.wav");
  ffmpeg(["-i", mix, "-af", `${loudnormArgs(mix, -14).replace("TP=-2", "TP=-1.5")},aresample=48000`, "-ar", "48000", "-ac", "2", final]);
  return { voice, music, final };
}

// ------------------------------------------------------------------ 5. deliverables + QA
function ebur(file) {
  const e = ffmpeg(["-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"]);
  const s = e.slice(e.lastIndexOf("Summary:"));
  return { integratedLUFS: +(/I:\s+(-?[\d.]+) LUFS/.exec(s)?.[1]), truePeakDBFS: +(/Peak:\s+(-?[\d.]+) dBFS/.exec(s)?.[1]) };
}
function deliver(TL, picturePath, audio) {
  ffmpeg(["-i", picturePath, "-i", audio.final, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
    "-shortest", "-movflags", "+faststart", "-metadata", "title=Retentia · CXO & Head of Customer Success pitch (9:16)", path.join(WORK, "main.mp4")]);
  // if the old file is open in a player, Windows keeps it locked: keep the new one beside it instead of failing
  try { fs.copyFileSync(path.join(WORK, "main.mp4"), OUT); }
  catch (e) { OUT = OUT.replace(/\.mp4$/, "-new.mp4"); fs.copyFileSync(path.join(WORK, "main.mp4"), OUT); log(`main file was locked (${e.code}); wrote ${path.basename(OUT)}`); }
  // WhatsApp copy: same 1080x1920 picture, two-pass x264 aimed safely under the 14 MB limit
  const aK = 96, vK = Math.floor((WA_TARGET_MB * 8 * 1024 * 1024) / 1000 / TL.total - aK);
  const passlog = path.join(WORK, "wa-pass");
  const base = ["-c:v", "libx264", "-preset", "slow", "-b:v", `${vK}k`, "-maxrate", `${Math.round(vK * 1.6)}k`, "-bufsize", `${vK * 3}k`,
    "-profile:v", "high", "-level", "4.2", "-pix_fmt", "yuv420p", "-r", String(FPS), "-g", "60", "-passlogfile", passlog];
  ffmpeg(["-i", picturePath, ...base, "-pass", "1", "-an", "-f", "mp4", "NUL"]);
  ffmpeg(["-i", picturePath, "-i", audio.final, ...base, "-pass", "2", "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", `${aK}k`, "-ar", "48000", "-ac", "2",
    "-shortest", "-movflags", "+faststart", OUT_WA]);
  for (const f of fs.readdirSync(WORK)) if (f.startsWith("wa-pass")) fs.rmSync(path.join(WORK, f), { force: true });
  return vK;
}
function qa(TL, vK) {
  const info = (f) => spawnSync(ffmpegPath, ["-hide_banner", "-i", f], { encoding: "utf8" }).stderr.split("\n").filter((l) => /Stream|Duration/.test(l)).map((l) => l.trim());
  const mb = (f) => +(fs.statSync(f).size / 1048576).toFixed(2);
  const report = {
    main: { file: path.basename(OUT), sizeMB: mb(OUT), durationS: +duration(OUT).toFixed(2), streams: info(OUT), loudness: ebur(OUT) },
    whatsapp: { file: path.basename(OUT_WA), sizeMB: mb(OUT_WA), underLimit: mb(OUT_WA) < WA_LIMIT_MB, videoKbps: vK, streams: info(OUT_WA), loudness: ebur(OUT_WA) },
    voice: "en-US-JennyNeural, rate -9% (same as Module 1)",
    safeZone: "content between y=180 and y=1580; captions end 360 px above the bottom edge",
  };
  fs.writeFileSync(path.join(QA, "qa-report.json"), JSON.stringify(report, null, 2));
  const dir = path.join(QA, "frames"); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const shots = [0.04, ...TL.scenes.map((s) => Math.min(s.end - 0.4, s.start + (s.end - s.start) * 0.72)), TL.total - 0.6];
  shots.forEach((t, i) => ffmpeg(["-ss", t.toFixed(2), "-i", OUT, "-frames:v", "1", "-q:v", "3", path.join(dir, `${String(i).padStart(2, "0")}-${t.toFixed(1)}s.jpg`)]));
  log(JSON.stringify({ main: report.main.sizeMB, wa: report.whatsapp.sizeMB, dur: report.main.durationS, lufs: report.main.loudness }));
}
function scriptMd(TL) {
  const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  const rows = BEATS.map((b) => `| ${fmt(TL.beats[b.id].start)} | ${b.id} | ${b.text} |`);
  fs.writeFileSync(path.join(HERE, "narration-script.md"),
    `# Retentia · CXO & Head of Customer Success vertical pitch: voiceover\n\nVoice: en-US-JennyNeural, -9% (same as Module 1). Runtime ${fmt(TL.total)}.\n` +
    `Times are where each line starts in \`retentia-cxo-pitch-9x16.mp4\`. Edit lines in \`narration.mjs\`, then run \`voice.mjs\` and \`build.mjs\`.\n\n| Starts | Beat | Line |\n| --- | --- | --- |\n${rows.join("\n")}\n`);
}

// ------------------------------------------------------------------ main
const TL = timeline();
fs.writeFileSync(path.join(QA, "timeline.json"), JSON.stringify({ total: TL.total, scenes: TL.scenes, captions: TL.captions, beats: Object.fromEntries(Object.entries(TL.beats).map(([k, b]) => [k, { start: b.start, speechEnd: b.speechEnd }])) }, null, 2));
log(`timeline: ${TL.total.toFixed(1)} s, ${TL.captions.length} caption pages`);
if (process.env.PREVIEW) { await preview(TL, process.env.PREVIEW.split(",").map(Number)); process.exit(0); }
const picturePath = process.env.ONLY === "audio" ? path.join(WORK, "picture.mp4") : await picture(TL);
const audio = sound(TL);
const vK = deliver(TL, picturePath, audio);
qa(TL, vK);
scriptMd(TL);
log("done:", OUT);
