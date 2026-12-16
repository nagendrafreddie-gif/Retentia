# Module 1B · Overview & Executive Pulse

`module-01b-overview.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo, about 6 min 12 s. A standalone file that sits between
Module 1 (My Profile) and Module 2 (Dashboard) when the series is joined.
Same voice, cards, music mix and edges as Modules 1 and 2: a 2-second fade straight into Scene 1, 4-second section
cards between scenes, and a 4-second outro card that fades into a 2-second blank `#0F172A` slate.

| File | What it is |
| --- | --- |
| `module-01b-overview.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-4.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-03.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check |
| `build-module-01b.mjs` | Rebuilds everything |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and lands on **Overview**: header, scope line, the five summary cards, Top risks |
| 2 | 01 · Reading the Top-Line Health & Renewal KPIs | Each card in turn: Accounts in view (7, avg score 64), Green (3), Amber (1), Red (3), Renewals ≤ 90d (3, all at risk) |
| 3 | 02 · One-Click Drill-Down from KPI Cards to Actionable Accounts | Amber card → Accounts filtered to Amber (Media Scale); back to Overview; Renewals card → 3 accounts renewing in 90 days; filter narrowed to 30 days (Redwood Clinics) |
| 4 | 03 · Scoped Overview: How a CSM Sees Their Own Portfolio | Daniel signs out; Marcus Webb (CSM) signs in; same cards scoped to his 3 accounts (2 Green, 0 Amber, 1 Red, 1 renewal at risk); wrap-up; outro and blank slate |

The app's Overview has one renewal card, for the company's renewal window (90 days at Acme); the 30- and 60-day views
are shown through the Accounts list's renewal filter, which is where that card leads.

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`) and CSM
  **Marcus Webb** (`marcus.webb@acmecloud.demo`, owns 3 of Acme's 7 accounts). The walkthrough ran against a scratch copy
  of `data/retentia.db` on a separate server (`:3200`); the live database was only ever opened read-only.
  In the copy, both got the demo password (from DEMO_PASSWORD), and Daniel's profile was set to how Module 1 leaves it
  (Male avatar 2, Head of Customer Success, United States) so the modules join up.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as Modules 1 and 2). "Acme" is sent to
  the voice as "Ack-mee" so it is said crisply; the written script keeps "Acme".
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). The cursor, the indigo focus frames, the card tooltip and the
  renewal dropdown list are overlays drawn in the browser for the recording only (native tooltips and dropdowns never
  reach a screen recording). No app code was changed.
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised,
  then ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro,
  0.9-second ramps, fading out over the final blank slate).
- The numbers in the narration match the sample data on 14 Dec 2026 (renewal windows are counted from today, so a
  re-recording on a much later date may need the renewal lines adjusted).

## Rebuild

From `retentia/` (PowerShell):

```powershell
node docs/videos/module-01b-overview/prepare-scratch-db.cjs "$env:TEMP\retentia-m01b\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-m01b\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3200
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3200"; node docs/videos/module-01b-overview/build-module-01b.mjs
```

- Re-record one scene: `$env:SCENES="3"` (the other scenes are replayed off camera so the app state matches).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`.
- Rewrite the timed script afterwards: `node docs/videos/module-01b-overview/write-script-md.mjs`.
