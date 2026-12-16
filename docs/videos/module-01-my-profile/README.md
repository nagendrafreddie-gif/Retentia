# Module 1 · My Profile & Account Settings

`module-01-my-profile.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo, about 6 min 37 s.
Starts with a 2-second fade straight into Scene 1 (room for your own spoken intro) and ends on a
2-second blank `#0F172A` slate (room to append the next module).

| File | What it is |
| --- | --- |
| `module-01-my-profile.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-5.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-04.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check |
| `build-module-01.mjs` | Rebuilds everything |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional), signed in as **Daniel Ortiz**, Company Admin
  (`daniel.ortiz@acmecloud.demo`). The walkthrough ran against a scratch copy of `data/retentia.db`
  on a separate server (`:3100`); the live database was only ever opened read-only.
  In the copy, Daniel's password was set to the demo password (from DEMO_PASSWORD) and his profile was cleared so the
  video starts from initials and empty fields. The video then changes his password (in the copy) to `Acme@Secure2027`.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9%.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95,
  real timestamps, about 60 fps while things move) and are encoded at a constant 30 fps (x264 CRF 16).
  The cursor, the indigo focus frames and the drawn dropdown lists are overlays added in the browser for
  the recording only (a native dropdown popup never reaches a screen recording). No app code was changed.
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised,
  then ridden by a volume envelope: about 23 dB under the voice while anyone speaks, swelled about 17 dB on each
  card and the outro with 0.9-second ramps, fading out over the final blank slate.
- Loudness: final mix about -16 LUFS integrated, peaks below -1 dBTP (see `qa/qa-report.json`).

## Rebuild

From `retentia/` (PowerShell):

```powershell
node docs/videos/module-01-my-profile/prepare-scratch-db.cjs "$env:TEMP\retentia-m01\data\retentia.db"
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-m01\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3100
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3100"; node docs/videos/module-01-my-profile/build-module-01.mjs
```

- Re-record one scene: `$env:SCENES="3"` (the other scenes are replayed off camera so the app state matches).
  Always re-run `prepare-scratch-db.cjs` first (stop the :3100 server while you do), because each run changes Daniel's password in the copy.
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
