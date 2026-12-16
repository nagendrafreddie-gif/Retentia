# Module 4 · Digest & Action Report

`module-04-digest-action-report.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo, about 7 min 56 s. A standalone
file, not joined to the other modules.
Same voice, cards, music mix and edges as Modules 1, 1B and 2: a 2-second fade straight into Scene 1, 4-second section
cards between scenes, and a 4-second outro card that fades into a 2-second blank `#0F172A` slate, so the modules can be
joined end to end.

| File | What it is |
| --- | --- |
| `module-04-digest-action-report.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-4.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-03.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check, and the two real `.xlsx` exports |
| `build-module-04.mjs` | Rebuilds everything |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against, with the sample digest history |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Digest & Action Report** from the left menu; the report line (weekly, changes since 7 Dec, 7 accounts, whole company), the summary numbers and the three lists |
| 2 | 01 · Inside the Automated Digest | The three summary numbers (4 Red/Amber or dropped, 2 worsened; 3 renewals in 90 days, none Green; 6 stale fields); list 1, Red/Amber accounts and score drops (Bluefin Amber 55 → Red 0, Lumen Green 85 → Red 70, Redwood Red 25 → 0, Media Scale new), Top drivers; list 2, upcoming renewals (28, 43, 68 days); where the cadence is set (**Scoring & Schedule**: weekly, 90 days, 30 days) |
| 3 | 02 · Exploring the Action Report | Back on the report: the Owner column; list 3, stale manual fields (Polaris never set, Tidewater since September…); Bluefin Logistics opened to inspect it (score explained, score history, Customer Sentiment marked Stale); **Export .xlsx** downloads the real file; **Export .csv** pointed out |
| 4 | 03 · Role Perspective: Admin Roll-Up vs. CSM Action Queue | Daniel signs out; Marcus Webb (CSM, Enterprise) signs in and opens the same page: 3 accounts, 1 at risk, 1 renewal, 3 stale fields, all his own; wrap-up; outro and blank slate |

### Where the storyboard differs from the product

- **The Digest and the Action Report are one page** in Retentia (`/w/digest`, menu item "Digest & Action Report"), not
  two tabs. The video walks it twice: first as the briefing (what changed this period), then as the follow-up list (who
  owns each item, what is out of date).
- **There are no action items with due dates, statuses or filters** on this page. The follow-up structure the product
  has is: every row names the account's owner, list 3 lists the hand-kept fields each owner needs to refresh, each
  account name opens the account, and the report exports to `.xlsx` (one sheet per list, with Owner and Business Unit
  columns) or `.csv`. The narration describes only those.
- **There is no period or scope selector on the page.** The cadence (daily / weekly / monthly), the renewal window and
  the stale-after days are set by a Company Admin under **Scoring & Schedule**, which the video shows (nothing is saved).
  The scope comes from the signed-in person's role, which Scene 4 shows.
- **No send / schedule-delivery feature**: the settings page states the report is in-app only for now (no email or Slack
  delivery), so the video does not show sending.

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`) and CSM
  **Marcus Webb** (`marcus.webb@acmecloud.demo`, owns 3 of Acme's 7 accounts). The walkthrough ran against a scratch copy
  of `data/retentia.db` on a separate server (`:3200`); the live database was only ever opened read-only.
  In the copy only: both got the demo password (from DEMO_PASSWORD); Daniel's profile was set to how Module 1 leaves it (Male
  avatar 2, Head of Customer Success, United States); Acme got four weeks of earlier sample score history (so the weekly
  report has a "period start" to compare with), and six of the hand-kept fields (Customer Sentiment, Executive Sponsor
  Engaged) were back-dated or cleared (so the stale-fields list has rows). Current scores, statuses, owners and renewal
  dates were not touched.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as the other modules). "Acme" is sent to
  the voice as "Ack-mee", "Edu" as "Ed-you" and "Export .xlsx" as "Export, dot X L S X"; the written script keeps the real words.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). The cursor, the indigo focus frames and the download bubble are
  overlays drawn in the browser for the recording only (browser chrome never reaches a page recording); the bubble shows
  the name and size of the real file the click downloaded, saved as `qa/digest-export-company-admin-daniel.xlsx`.
  No app code was changed.
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised,
  then ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro,
  0.9-second ramps, fading out over the final blank slate).
- The numbers in the narration match the sample data on 14 Dec 2026. The renewal days and the "changes since" date are
  counted from today, so a re-recording on a later date needs those lines adjusted.

## Rebuild

From `retentia/` (PowerShell):

```powershell
node docs/videos/module-04-digest-action-report/prepare-scratch-db.cjs "$env:TEMP\retentia-m04\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-m04\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3200
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3200"; node docs/videos/module-04-digest-action-report/build-module-04.mjs
```

- Re-record one scene: `$env:SCENES="3"` (the other scenes are replayed off camera so the app state matches).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`.
- Rewrite the timed script afterwards: `node docs/videos/module-04-digest-action-report/write-script-md.mjs`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
