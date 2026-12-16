# Module 0 · Executive Introduction

`module-00-intro.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo. A standalone executive intro built
from the three-slide deck `docs/Retentia_ Lean Customer Success Early Warning.pptx`, recreated as animated
infographics (not slide screenshots). It ends on a 1.5-second silent `#0F172A` slate, so it can be placed
straight in front of Module 1.

| Segment | Source slide | What it shows |
| --- | --- | --- |
| Opening card | (title) | R-pulse emblem, Retentia, "Lean Customer Success Early Warning", Green/Amber/Red health dots |
| Scene 1 · The Enterprise CS ROI Trap | Slide 1 | 100-cell waffle (80% rarely or never used, 12% core), Pendo source, 12% of features vs 80% of daily usage bars, budget-burn card |
| Card 02 · Introducing Retentia | | Section card in the Module 1 style |
| Scene 2 · Three Pillars | Slide 2 | Early Warning (amber, decay line flagged early), Risk Mitigation (red, alerts sorted High/Medium/Low), Churn Mitigation (green, health ring recovering, renewal protected) |
| Card 03 · Executive Outcomes | | Section card |
| Scene 3 · Executive Outcomes | Slide 3 | Day 1 (spreadsheet to live, months of setup struck out), 100% explainable deductions, Lean ROI spend bars, closing statement |
| Outro card | | Emblem and tagline, music fades out into the silent slate |

| File | What it is |
| --- | --- |
| `module-00-intro.mp4` | The finished video |
| `narration-script.md` | Readable voiceover with each line's start time |
| `narration.mjs` | The script as data: edit a line, then rebuild (only changed lines are re-voiced) |
| `segments/*.mp4` | Each card and scene on its own (picture only); `scene-N.cues.json` has the beat timings |
| `audio/*.mp3` | One voice clip per line (`scene-2-a.mp3` is from an earlier draft and is not used) |
| `qa/` | Key frames of every segment, loudness and music-level measurements, timeline, music envelope |
| `build-module-00.mjs` | Rebuilds everything |

## How it was made

- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, rate -9% (same as Module 1). Every line paraphrases
  the deck; no figures were added beyond the deck's 80%, 12%, 615 subscriptions, Day 1 and 100%.
- Picture: each segment is an HTML/CSS/SVG page rendered in headless Chromium frame by frame on an exact
  30 fps clock (every CSS animation is paused and set to the frame time), so motion is perfectly smooth and
  timed to the narration. Segments are joined with 0.8-second cross-dissolves (1.0 s into the final slate).
  No app server or database is used, so nothing touches :3000 or any running recording.
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, gently levelled (`dynaudnorm`), started
  10 seconds in (`MUSIC_OFFSET`) so the track's quieter break falls under narration, looped with 3-second
  crossfades, normalised to -17 LUFS, then ridden by a volume envelope: 0.13 (13%) under the narration and
  about 70% on the opening, both section cards and the outro (each swell's gain is matched to the music under
  it, so all four land within about 1.5 dB), with 0.9-second ramps, fading to silence over 2.4 seconds so the
  last 1.5 seconds are silent.
- Loudness: voice -16 LUFS; final mix about -17 LUFS integrated, peaks about -4 dBFS (`qa/qa-report.json`).

## Rebuild

From `retentia/` (PowerShell):

```powershell
node docs/videos/module-00-intro/build-module-00.mjs
```

- Voice only, to check line lengths: `$env:ONLY="voice"`.
- Re-render some segments only: `$env:SEGMENTS="scene-2,outro"`.
- Only re-mix (music, levels): `$env:ONLY="assemble"`.
