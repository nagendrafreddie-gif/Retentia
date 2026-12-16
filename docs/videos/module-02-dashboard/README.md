# Module 2 · Portfolio Dashboard & Role-Based Visibility

`module-02-dashboard.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo, about 6 min 58 s. A standalone file,
not joined to Module 1.
Same voice, cards, music mix and edges as Module 1: a 2-second fade straight into Scene 1, 4-second section
cards between scenes, and a 4-second outro card that fades into a 2-second blank `#0F172A` slate, so Module 1
and Module 2 can be joined end to end.

| File | What it is |
| --- | --- |
| `module-02-dashboard.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-5.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-04.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check, and the two real PDF exports |
| `build-module-02.mjs` | Rebuilds everything |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Dashboard** from the left menu; the headline numbers |
| 2 | 01 · Reading the Portfolio Charts | Health distribution (Green / Amber / Red), health by internal business unit, renewal pipeline (≤ 30d … > 90d), early-warning drivers, regional breakdown, all for the whole company (7 accounts) |
| 3 | 02 · Exporting Presentation-Ready PDF Reports | **Export to PDF**: the print window with the report layout (no menu, header with company, author and timestamp) |
| 4 | 03 · Switching Roles: Company Admin vs. CSM View | Daniel signs out; Marcus Webb (CSM, Enterprise team) signs in and opens Dashboard |
| 5 | 04 · Scoped Dashboard Visibility in Action | Same layout, scoped to Marcus's 3 accounts; his own PDF export; wrap-up; outro and blank slate |

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`) and CSM
  **Marcus Webb** (`marcus.webb@acmecloud.demo`, owns 3 of Acme's 7 accounts). The walkthrough ran against a scratch copy
  of `data/retentia.db` on a separate server (`:3200`); the live database was only ever opened read-only.
  In the copy, both got the demo password (from DEMO_PASSWORD), and Daniel's profile was set to how Module 1 leaves it
  (Male avatar 2, Head of Customer Success, United States) so the modules join up.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as Module 1).
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). The cursor, the indigo focus frames, the chart tooltips and the
  print window are overlays drawn in the browser for the recording only: native tooltips and the OS print dialog never
  reach a screen recording. The report shown in the print window is the app's own print layout (print styles emulated).
  The real PDF files the button produces are in `qa/dashboard-export-*.pdf`. No app code was changed.
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised,
  then ridden by the Module 1 volume envelope: about 23 dB under the voice while anyone speaks, swelled about 17 dB on
  each card and the outro with 0.9-second ramps, fading out over the final blank slate.
- The numbers in the narration match the sample data on the recording date (renewal windows are counted from today,
  so a re-recording on a much later date may need the renewals lines adjusted).

## Rebuild

From `retentia/` (PowerShell):

```powershell
node docs/videos/module-02-dashboard/prepare-scratch-db.cjs "$env:TEMP\retentia-m02\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-m02\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3200
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3200"; node docs/videos/module-02-dashboard/build-module-02.mjs
```

- Re-record one scene: `$env:SCENES="3"` (the other scenes are replayed off camera so the app state matches).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
