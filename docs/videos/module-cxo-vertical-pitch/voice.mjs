// Voices every beat in narration.mjs with the Module 1 voice (en-US-JennyNeural, -9%) and keeps the word timings
// Edge returns, so the burned-in captions can follow the voice word by word. Only changed lines are re-voiced.
// Usage (from retentia/): node docs/videos/module-cxo-vertical-pitch/voice.mjs
import ffmpegPath from "ffmpeg-static";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BEATS, ttsText } from "./narration.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VOICE = "en-US-JennyNeural", RATE = "-9%";
const AUDIO = path.join(HERE, "audio"), WORK = path.join(HERE, ".work");
fs.mkdirSync(AUDIO, { recursive: true }); fs.mkdirSync(WORK, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function duration(file) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-i", file, "-f", "null", "-"], { encoding: "utf8", maxBuffer: 64 << 20 });
  const all = [...r.stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)];
  const t = all[all.length - 1];
  return +t[1] * 3600 + +t[2] * 60 + +t[3];
}

async function synth(text, mp3, meta) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const tts = new MsEdgeTTS();
    const tmp = fs.mkdtempSync(path.join(WORK, "tts-"));
    try {
      await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
      const { audioFilePath, metadataFilePath } = await tts.toFile(tmp, text, { rate: RATE });
      if (fs.statSync(audioFilePath).size < 4000) throw new Error("empty audio");
      fs.copyFileSync(audioFilePath, mp3);
      fs.copyFileSync(metadataFilePath, meta);
      return;
    } catch (e) {
      console.log(`  TTS attempt ${attempt} failed: ${e.message}`);
      if (attempt === 5) throw e;
      await sleep(2000 * attempt);
    } finally {
      try { tts.close(); } catch {}
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}

let total = 0;
for (const b of BEATS) {
  const mp3 = path.join(AUDIO, `${b.id}.mp3`), meta = path.join(AUDIO, `${b.id}.words.json`), stampFile = mp3 + ".txt";
  const stamp = `${VOICE}|${RATE}|${ttsText(b)}`;
  if (!(fs.existsSync(mp3) && fs.existsSync(meta) && fs.existsSync(stampFile) && fs.readFileSync(stampFile, "utf8") === stamp)) {
    console.log(`Voicing ${b.id}…`);
    await synth(ttsText(b), mp3, meta);
    fs.writeFileSync(stampFile, stamp);
  }
  const d = duration(mp3); total += d;
  console.log(`${b.id.padEnd(11)} ${d.toFixed(2)} s`);
}
console.log(`Speech total ${total.toFixed(1)} s`);
