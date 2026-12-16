# Module 10 · Scoring & Schedule

`module-scoring-schedule.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo. A standalone file, not joined to the
other modules.
Same voice, cards, music mix and edges as Modules 1, 1B, 2, 4, 5, Users & Access, Roles & Business Units, Metric Registry
and Health Rules: a 2-second fade straight into Scene 1, 4-second section cards between scenes, and a 4-second outro card
that fades into a 2-second blank `#0F172A` slate, so the modules can be played end to end. The cards say "Module 10 ·
Scoring & Schedule" (the page after Health Rules, which is Module 9, in sidebar order); set `MODULE_NUMBER` and run with
`ONLY=cards` to change it.

| File | What it is |
| --- | --- |
| `module-scoring-schedule.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-4.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-03.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check |
| `build-module-scoring-schedule.mjs` | Rebuilds everything (same pipeline as Health Rules; only the storyboard differs) |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Scoring & Schedule** (right below Health Rules): the subtitle (Acme Cloud Corp · Growth plan · 20 seats, managed by the platform owner); the two boxes and the single **Save & recalculate** button; nothing runs on a timer, scores are recalculated when something changes, and the report is in-app only (the page's own "Phase 1: no email/Slack delivery" note) |
| 2 | 01 · Setting the Score Bands | Starting base score 100, Green at or above 70, Amber at or above 40 (same numbers as the Health Rules header); Amber 80 → **Save & recalculate** → refused: "Amber threshold must be at or below the Green threshold.", the boxes reset; base score 90 → "Settings saved. Scores recalculated."; Company Audit Log (said, not opened) |
| 3 | 02 · Seeing the Effect on Scores | Accounts: Granite Peak Bank, Polaris Media, Tidewater Energy 100 → 90 (still Green), Media Scale 80 → 70, Lumen Edu Group 70 → 60, the two accounts at 0 stay at 0; Lumen's Health score explained: base 90, Renewal at risk −30, final 60, score band Amber (Green ≥ 70) but rule flag Red → Status Red; Score history's new entry (70 → 60) |
| 4 | 03 · The Report Schedule & Time Windows | Reporting cadence (Daily / Weekly / Monthly shown) → Daily; Upcoming renewal window 90 → 180; Manual field is stale after 30 kept; save; Digest & Action Report: "Daily report · changes since" yesterday, each account's score now / at period start / change (−10), Media Scale "new / no baseline", Renewals ≤ 180 days = 4 (Tidewater Energy, 148 days, joins), Stale manual fields empty; settings put back (Weekly, 90, base 100) and saved; wrap-up pointing to the Company Audit Log; outro and blank slate |

### What the narration is based on

Everything shown is the product as built (`app/w/admin/settings/page.tsx`, `app/actions/config.ts`
(`updateCompanySettingsAction`), `lib/scoring.ts`, `lib/digest.ts`, `app/w/digest/page.tsx`, `app/w/page.tsx`,
`app/w/accounts/page.tsx`, `app/w/accounts/[id]/page.tsx`):

- **One form, six settings.** Reporting cadence, Upcoming renewal window (days), Manual field is stale after (days),
  Starting base score, Green at or above, Amber at or above (else Red), saved together by **Save & recalculate**.
- **Saving** checks the cadence and every number (base and bands 0 to 1000, renewal window 1 to 730, stale 1 to 365),
  refuses an Amber line above the Green line, writes `settings.update` to the Company Audit Log, and recalculates every
  account in the company.
- **Score bands** (`lib/scoring.ts`): base + points of every active rule that fires; band Green ≥ `green_min`, Amber ≥
  `yellow_min`, else Red; a rule flag can only make the status worse.
- **Reporting cadence** (`lib/digest.ts`): how far back the Digest compares scores (1, 7 or 30 days), using the score
  history.
- **Upcoming renewal window**: the Digest's renewals list, the Overview "Renewals" tile and the Accounts renewal filter.
  Health rules keep their own day counts (Renewal at risk still uses 90).
- **Stale after**: hand-entered (CSM & Manager updatable) fields not updated in this many days are listed in the Digest
  and marked on the account page.

### Asked for in the brief but not built (so not shown)

The brief mentioned schedule intervals, manual and scheduled run triggers, and run history or logs. Retentia does not
have these yet: Phase 1 has **no background scheduler, no scheduled scoring runs, no run history or run log, and no
email or Slack delivery** of the Digest. The only "schedule" is the Reporting cadence, which sets the Digest's comparison
window. Scores are recalculated straight away when data, metrics, rules or these settings change, and on demand with
**Recalculate All Scores** (on Accounts and Health Rules; shown in Module 9). The video says this plainly in Scene 1 and
4, and demonstrates the live recalculation that does exist (each Save & recalculate).

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`). The
  walkthrough ran against a scratch copy of `data/retentia.db` on a separate server (`:3330`); the live database was only
  ever opened read-only, the live server on `:3000` was not touched, and no app code was changed. In the copy only:
  Daniel got the demo password (from DEMO_PASSWORD), his profile was set to how Module 1 leaves it, and all sessions were cleared.
  The refused save, the base-score change, the schedule change, the recalculations and putting the settings back were
  all made on camera by the real app.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as the other modules). "Acme" is sent to
  the voice as "Ack-mee", " / " is read as "or" and "&" as "and"; the written script keeps the real words.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). Overlays drawn in the browser for the recording only: the cursor,
  the indigo focus frames and the popup of the Reporting cadence dropdown (built from its real options; the value is then
  really selected).
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised, then
  ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro, 0.9-second
  ramps, fading out over the final blank slate).
- The Daily digest compares against score history older than one day. In the sample data that history is from
  12 Dec 2026, so the "−10" changes appear; Media Scale's only history entry is newer, so it shows "new / no baseline".
  Dates on screen are the recording day's.

## QA (last build, `qa/qa-report.json`)

- 454.5 s (7 min 35 s), 1920x1080 30 fps H.264 High + AAC 48 kHz stereo; 0 browser console errors or failed requests.
- Loudness: final -16.2 LUFS integrated, true peak -4.1 dBFS; voice stem -16.1 LUFS; music under the voice -40.4 dB mean,
  on the cards -22.5 dB (voice 24.1 dB above the ducked music, swell +17.9 dB). Health Rules for comparison: -16.3 LUFS,
  23.2 dB and +16.7 dB; Metric Registry: -16.3 LUFS, 24.0 dB and +18.0 dB.
- Key frames for every scene, card, outro and the blank slate are in `qa/frames/`.
- **App behaviour found while recording (app code left unchanged):** after a successful **Save & recalculate**, the form
  resets and the *Reporting cadence* dropdown goes back to the value it had when the page was opened (the number boxes do
  show the saved values; the saved setting itself is correct). The walkthrough reloads the page after the two saves that
  change the cadence, and the narration says so; the old value is visible for about two seconds before each reload.

## Rebuild

From `retentia/` (PowerShell). The walkthrough changes the scratch copy, so start from a fresh one every time (stop the
`:3330` server first, because it holds the copy open):

```powershell
node docs/videos/module-scoring-schedule/prepare-scratch-db.cjs "$env:TEMP\retentia-mss\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-mss\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3330
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3330"; node docs/videos/module-scoring-schedule/build-module-scoring-schedule.mjs
```

- Re-record one scene: `$env:SCENES="3"` (the other scenes are replayed off camera so the app state matches, so this still
  needs a fresh scratch copy).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`. Re-render the cards too: `$env:ONLY="cards"`.
- Rewrite the timed script afterwards: `node docs/videos/module-scoring-schedule/write-script-md.mjs`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
