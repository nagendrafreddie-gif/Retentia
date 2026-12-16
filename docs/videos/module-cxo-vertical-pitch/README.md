# Retentia · CXO & Head of Customer Success vertical pitch (9:16)

`retentia-cxo-pitch-9x16.mp4`: 1080x1920 portrait, 30 fps, H.264 High + AAC 48 kHz stereo, about 1 min 53 s.
`retentia-cxo-pitch-9x16-whatsapp.mp4`: the same video, two-pass encoded to stay under 14 MB for WhatsApp.
Made natively for vertical (WhatsApp, Instagram Reels, YouTube Shorts, LinkedIn mobile): no 16:9 footage is cropped or reused.

## Storyboard

| # | Beat | Picture |
| --- | --- | --- |
| 1 | Hook | PilotOpsAI card (navy `#060D1F`, cyan `#0EA5E9`/`#38BDF8`): "Paying for a CS platform where 80% of features sit unused?", fully drawn on frame 1 |
| 2 | Launch | PilotOpsAI logo, "is launching soon", the indigo R-pulse emblem bursts in as the background turns to Retentia slate `#0F172A` |
| 3 | Promise | Retentia wordmark and the three questions every leader and CSM asks |
| 4 | Glance | Phone: Dashboard KPIs; chips 7 accounts, 64 average health, 3 renewals at risk |
| 5 | Where risk sits | Phone scrolls: business units, renewal pipeline, top warning signs |
| 6 | Explainable scores | Tap Bluefin Logistics in Accounts, the score breakdown, -30 rule highlighted |
| 7 | No-code rules | Health Rules builder, AND/OR highlighted |
| 8 | Spreadsheet in | Import Excel/CSV column mapping (file parsed only, never imported), then Accounts sorted by risk |
| 9 | Weekly digest | Digest & Action Report: Red/Amber, upcoming renewals, Excel export |
| 10 | Visibility | Two phones: Head of Customer Success (7 accounts) and a CSM (3 accounts) |
| 11 | Outro | "Retentia · by PilotOpsAI", "Early Warning System"; the phone shows the live pilotopsai.co/products/retentia page scrolling from its hero to "See Retentia in Action"; demo URL, QR code to that page, sales@pilotopsai.co |

## Files

| File | What it is |
| --- | --- |
| `narration.mjs` | Each line twice: `text` (the captions) and `say` (what the voice reads, with phonetic hyphens and pauses) |
| `narration-script.md` | Readable script with each line's start time |
| `voice.mjs` | Voices each line with word timings (`audio/*.mp3`, `audio/*.words.json`); only changed lines are re-voiced |
| `capture.mjs` | Real mobile captures of the app (`captures/*.png`, 390x844 viewport, deviceScaleFactor 3, touch) |
| `capture-site.mjs` | Live mobile capture of pilotopsai.co/products/retentia (390x844, deviceScaleFactor 2): `captures/retentia-live-demos-mobile.png` (scrolled to the demo videos), `site-full.png`, `site-hero.png` |
| `make-qr.cjs` | Writes `assets/qr-pilotopsai-retentia.png` (needs the `qrcode` package from a folder outside the app) |
| `stage.html` | Draws every frame: cards, phone bezel, chips, highlights, captions |
| `build.mjs` | Timeline, frame rendering, audio mix, both encodes, QA |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the captures run against |
| `qa/` | Key frames, timeline, loudness and size report |

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Captures signed in as Daniel Ortiz (Company Admin, Head of Customer Success)
  and Marcus Webb (CSM). The app ran on `:3000` against a scratch copy of `data/retentia.db`; the live database was only
  opened read-only to make the copy.
- Retentia has no phone layout yet (a fixed desktop menu takes 240 px), so for the recording only, a small stylesheet hides
  that menu and trims page padding. Everything else is the live page at 390 px wide. No app code was changed.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, rate -9% (same as Module 1). Captions follow Edge's word timings.
- Captions: 52 px extra-bold, at most 2 lines, about 4 to 6 words a line, the spoken word tinted.
- Safe zone: every headline, phone and chip sits between y=180 and y=1580; captions end 360 px above the bottom edge.
- Music: `docs/paulyudin-business-508964.mp3`, ducked under the voice, lifted for the outro tail. Final mix -14 LUFS, true peak under -1 dBTP.

## Rebuild

From `retentia/` (PowerShell), with a current production build:

```powershell
node docs/videos/module-cxo-vertical-pitch/prepare-scratch-db.cjs "$env:TEMP\retentia-cxo\data\retentia.db"
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-cxo\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3000
```

Then in a second window:

```powershell
node docs/videos/module-cxo-vertical-pitch/capture.mjs
node docs/videos/module-cxo-vertical-pitch/capture-site.mjs
node docs/videos/module-cxo-vertical-pitch/voice.mjs
node docs/videos/module-cxo-vertical-pitch/build.mjs
```

- Layout check only: `$env:PREVIEW="3,25,60"` writes stills to `.work/preview`.
- Re-mix audio only: `$env:ONLY="audio"`.
