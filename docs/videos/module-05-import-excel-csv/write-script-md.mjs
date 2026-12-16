// Writes narration-script.md from narration.mjs and the timeline of the last build (qa/timeline.json).
// Run after build-module-05.mjs: node docs/videos/module-05-import-excel-csv/write-script-md.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MODULE, SCENES } from "./narration.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const tl = JSON.parse(fs.readFileSync(path.join(HERE, "qa", "timeline.json"), "utf8"));
const ts = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const cue = new Map(tl.cues.map((c) => [c.id, c]));
const seg = (id) => tl.segments.find((s) => s.id === id);
const out = [
  `# Module ${MODULE.number}: ${MODULE.title}: narration script`, "",
  "Voice: Microsoft Edge neural TTS, en-US-JennyNeural at -9% speaking rate. Demo data: Acme Cloud Corp (fictional), " +
  "signed in as Daniel Ortiz (Company Admin). Imported file: sample-data/acme-historical-accounts-import.csv.", "",
  "Edit the lines in `narration.mjs` (not this file), then rebuild; only changed lines are re-voiced. Times are positions in `module-05-import-excel-csv.mp4`.", "",
];
SCENES.forEach((s, i) => {
  if (i > 0) {
    const c = seg(`card-0${i}`);
    out.push(`### Transition card · 0${i} · ${s.card} (${ts(c.start)} to ${ts(c.end)}, music swells)`, "");
  }
  const sg = seg(s.id);
  out.push(`## Scene ${i + 1}: ${s.title} (${ts(sg.start)} to ${ts(sg.end)})`, "");
  for (const [k, text] of Object.entries(s.beats)) out.push(`**${k}** · ${ts(cue.get(`${s.id}-${k}`).start)}  `, text, "");
});
const o = seg("card-outro"), b = tl.segments.find((s) => s.kind === "blank");
out.push(`### Outro card · Module complete (${ts(o.start)} to ${ts(o.end)}, music swells)`, "",
  `### Blank #0F172A slate (${ts(b.start)} to ${ts(tl.total)}, music fades out)`, "");
fs.writeFileSync(path.join(HERE, "narration-script.md"), out.join("\n"));
console.log("narration-script.md written");
