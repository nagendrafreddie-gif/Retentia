# Module 5 · Import Excel / CSV & Historical Data Ingestion

`module-05-import-excel-csv.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo, about 8 min 50 s (34.6 MB). A standalone
file, not joined to the other modules.
Same voice, cards, music mix and edges as Modules 1, 1B, 2 and 4: a 2-second fade straight into Scene 1, 4-second section
cards between scenes, and a 4-second outro card that fades into a 2-second blank `#0F172A` slate, so the modules can be
joined end to end.

| File | What it is |
| --- | --- |
| `module-05-import-excel-csv.mp4` | The finished module |
| `sample-data/acme-historical-accounts-import.csv` | The dummy spreadsheet imported on camera (Acme Cloud Corp, made-up data) |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-4.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-03.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check, and the real import template downloaded on camera |
| `build-module-05.mjs` | Rebuilds everything |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `make-sample-csv.mjs` | Rewrites the sample CSV (its Days to Renewal column is counted from a given day) |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Import Excel / CSV** under Company Admin; the three steps; **Download .xlsx Template** downloads the real template; the sample file is shown in a spreadsheet viewer (account columns, today's metrics, history columns, notes) |
| 2 | 01 · Preparing & Uploading Historical Spreadsheet Data | **Choose File** → the file is read (15 rows, 18 columns); every column auto-matched by name, sample values, CSM Notes set to Ignore (+ New metric pointed out); owners matched by email, teams to business units; blanks are ignored; **Import 15 row(s)** → "8 created · 7 updated · 0 unchanged · 0 issue(s)" |
| 3 | 02 · How Configuration Turns Historical Data Into Live Health Scores | **Health Rules** (base 100, rule deductions and flags, Green ≥ 70 / Amber ≥ 40; Renewal at risk fires on 5 accounts); **Overview** (15 accounts: 7 Green, 3 Amber, 5 Red; 6 renewals ≤ 90 d, 5 at risk; Harborview Hotels and Northwind Retail Germany in Top risks); **Dashboard** (ARR at risk $2.1M of $6.6M, ARR share, renewal pipeline, the score trend starting today, Northwind Retail Group family); **Accounts** with the history columns |
| 4 | 03 · Ready for Immediate Action Across Your Team | Harborview Hotels: score explained (100 − 30 − 20 − 15 − 10 = 25, Red), history columns (adoption 61% → 38%, revenue $720K → $620K, 5 years, 4 renewals), "via import" on every value, the account's audit entry; **Company Audit Log** (`import.complete`: 15 rows, 8 created, 7 updated, 0 errors, then one `account.import` per account); wrap-up; outro and blank slate |

### The sample spreadsheet

`acme-historical-accounts-import.csv` uses exactly the template's columns (Account Name, Account Owner, Business Unit,
Renewal Date, Parent Account Name, Child Segment Label, then every metric in Acme's Metric Registry) plus one free-text
column, CSM Notes, that the importer ignores. 15 rows:

- **7 existing Acme accounts** (Bluefin Logistics … Media Scale) with their current values unchanged; the import adds their
  ARR and history columns, and refreshes Days to Renewal to today's count, so their scores do not change (→ "7 updated").
- **8 new accounts** (→ "8 created"), including a customer family: **Northwind Retail Group** (Parent) with **Northwind
  Retail Germany** and **Northwind Retail UK** as Child accounts (segments Germany, United Kingdom). The children's owner is
  left blank, so they inherit the parent's CSM (Marcus Webb), which the import log records.
- History columns: **ARR** (today), **Revenue 12 Months Ago**, **Adoption 6 Months Ago**, **Renewals Completed**,
  **Years as Customer**.

### Where the storyboard differs from the product

- **History is imported as columns, not as dated snapshots.** The importer takes one row per account (accounts are matched
  by name) and keeps one current value per metric; it has no "as of" date column. A file with several rows per account
  would simply apply them in order, with the last row winning. So the sample file carries history the way the product can
  store it: as extra metrics on each account (revenue a year ago, adoption six months ago, renewals completed, years as
  customer). These values are shown on the account page and in the Accounts list, but the health rules only compare a
  metric with a fixed value, so they do not use them.
- **Score history is not back-filled.** `score_history` is written by Retentia's own scoring, so imported accounts get one
  reading on the day of the import, and the Dashboard's 12-week trend line starts there. The narration says this plainly
  ("this trend line will fill in week by week from here").
- **The five history/ARR metrics were added to Acme's Metric Registry before recording** (scratch copy only, see below),
  the way an admin adds them on the Metric Registry page, so every column matches automatically. The importer's
  **+ New metric** button can also create them during an import; the video points it out on the notes column but does
  not use it.
- **There is no separate validation screen.** Before importing, the page shows the column match (with sample values),
  the owner match and the business-unit match, with unmatched values outlined in amber. Values in each row (dates,
  numbers, picklist options, Yes/No) are checked while the rows are saved; problems are listed by row number in the
  result, and the other rows still import. The video shows the 0-issue result.
- **No scoring schedule.** Scores are recalculated straight after the import (and after any rule, settings or value
  change). **Scoring & Schedule** holds the score bands and the Digest cadence; the video shows the bands on the Health
  Rules page header instead.

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`). The
  walkthrough ran against a scratch copy of `data/retentia.db` on a separate server (`:3200`); the live database was only
  ever opened read-only, and no app code was changed. In the copy only: Daniel got the demo password (from DEMO_PASSWORD) and his
  profile was set to how Module 1 leaves it (Male avatar 2, Head of Customer Success, United States); the five metrics
  above were added to Acme's Metric Registry (each logged as `metric.create`, dated the day before); all sessions were
  cleared. The import itself was done on camera by the real importer.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as the other modules). "Acme" is sent to
  the voice as "Ack-mee", "Import Excel / CSV" as "Import Excel or C S V" and "Download .xlsx Template" as "Download, dot
  X L S X Template"; the written script keeps the real words.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). Overlays drawn in the browser for the recording only: the cursor,
  the indigo focus frames, the download bubble (name and size of the real template file the click downloaded, saved in
  `qa/`), the spreadsheet viewer (the real CSV's cells), and the Open dialog (the click on Choose File opens the real
  file chooser, which Playwright then answers with the sample file).
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised, then
  ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro, 0.9-second
  ramps, fading out over the final blank slate).
- The numbers in the narration match the sample data on 14 Dec 2026. Days to Renewal in the CSV and the renewal windows
  are counted from that day, so a re-recording on a later date needs `make-sample-csv.mjs` re-run and the numbers checked.

## Rebuild

From `retentia/` (PowerShell). The walkthrough imports the file, so start from a fresh scratch copy every time (stop the
`:3200` server first, because it holds the copy open):

```powershell
node docs/videos/module-05-import-excel-csv/prepare-scratch-db.cjs "$env:TEMP\retentia-m05\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-m05\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3200
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3200"; node docs/videos/module-05-import-excel-csv/build-module-05.mjs
```

- Re-record one scene: `$env:SCENES="3"` (the other scenes are replayed off camera so the app state matches, including the
  import in Scene 2, so this still needs a fresh scratch copy).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`.
- Rewrite the timed script afterwards: `node docs/videos/module-05-import-excel-csv/write-script-md.mjs`.
- Regenerate the sample file for another day: `$env:TODAY="2026-12-14"; node docs/videos/module-05-import-excel-csv/make-sample-csv.mjs`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
