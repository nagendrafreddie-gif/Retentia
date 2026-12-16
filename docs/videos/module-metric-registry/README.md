# Module 8 · Metric Registry

`module-metric-registry.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo, about 8 min 38 s. A standalone file, not
joined to the other modules.
Same voice, cards, music mix and edges as Modules 1, 1B, 2, 4, 5, Users & Access and Roles & Business Units: a 2-second
fade straight into Scene 1, 4-second section cards between scenes, and a 4-second outro card that fades into a 2-second
blank `#0F172A` slate, so the modules can be played end to end. The cards say "Module 8 · Metric Registry" (the page after
Roles & Business Units, which is Module 7, in sidebar order); set `MODULE_NUMBER` and run with `ONLY=cards` to change it.

| File | What it is |
| --- | --- |
| `module-metric-registry.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-5.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-04.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check |
| `build-module-metric-registry.mjs` | Rebuilds everything (same pipeline as Roles & Business Units; only the storyboard differs) |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Metric Registry**: the header (what metrics drive); the six Acme metrics and their columns (format, Quantitative / Qualitative, goal direction, who may update); Adoption is a percentage, Days to Renewal / NPS / Open Escalations are numbers, Customer Sentiment a five-choice dropdown (best to worst), Executive Sponsor Engaged yes / no; Open Escalations is lower-is-better; the "values · rules" counts (Customer Sentiment: 7 values, 2 rules) |
| 2 | 01 · Adding a New Metric | **Add metric**: Training Completion, Quantitative; Format / Unit set to Picklist / Dropdown to show the options box, then Percentage; Higher is Better; Data Import / Admin Only; a description → "Metric "Training Completion" created."; it joins the bottom with 0 values · 0 rules; the ▲ arrow moves it up two places (order = account page and Excel template order) |
| 3 | 02 · Editing & Protecting Metrics | **Edit** on Training Completion: the same fields and the warning that switching between number and non-number formats clears stored values; Editable by = CSM & Manager Updatable → Save metric → "Saved. Scores recalculated."; **Delete** on Customer Sentiment, clicked twice → refused: "Used by rule(s): Renewal at risk…; Negative sentiment. Edit or delete those rules first." (nothing deleted) |
| 4 | 03 · Metrics on Each Account | Accounts › Redwood Clinics: Health score explained (100 start, six rules fired, Negative sentiment because Customer Sentiment is Detractor, final 0); the Metrics table in registry order with value, format, Import / Admin only vs CSM & Manager updatable labels, and Training Completion marked **Stale** (no value); inline **update**: Customer Sentiment → Neutral with a note, Training Completion → 40 %; both show today's date and Daniel; Stale gone; the score is recalculated to 15 (Negative sentiment no longer fires), still Red |
| 5 | 04 · Metrics Across Retentia | Health Rules › New rule: the IF list is the registry (Training Completion (%) included); a number metric gets < … between, a dropdown metric gets == / != and its own choices (left unsaved); Import Excel / CSV: the Download .xlsx Template button (one column per metric, plus a Guide sheet), import mapping, a new metric from an unmatched column; wrap-up; outro and blank slate |

### What the narration is based on

Everything shown is the product as built (`app/w/admin/metrics/page.tsx`, `components/metric-form.tsx`,
`components/metric-row.tsx`, `app/actions/config.ts`, `lib/metric-utils.ts`, `lib/accounts.ts`,
`app/w/accounts/[id]/page.tsx`, `components/inline-metric.tsx`, `app/actions/accounts.ts`, `components/rule-builder.tsx`,
`app/w/admin/rules/page.tsx`, `app/w/admin/import/page.tsx`, `app/api/template/route.ts`, `components/importer.tsx`):

- **Fields** are the real ones: Name, Type (Quantitative / Qualitative), Format / Unit (Percentage, Number, Currency,
  Picklist / Dropdown, Boolean), Goal direction, Editable by (Data Import / Admin Only, CSM & Manager Updatable),
  Description, and picklist options (comma or newline separated, best → worst; at least two).
- **Counts**: "N values · M rules" are the stored values for the metric and the health rules whose conditions use it.
- **Order**: the ▲ ▼ arrows set `sort_order`, which is the order on account pages, in the rule builder and in the template.
- **Edit**: switching between a numeric and a non-numeric format clears stored values (as the form warns); a picklist
  edit drops values no longer in the list; every save recalculates all scores.
- **Delete** is a two-click confirm and is refused while any rule uses the metric (the error names the rules); otherwise
  the metric and its values are removed. Create, update and delete go to the Company Audit Log (said, not shown).
- **On an account**, admins can update every metric inline; other users only CSM & Manager ones (`canEditMetric`).
  CSM & Manager metrics with no value, or a value older than the company's stale window (30 days for Acme), are
  marked Stale. An update recalculates that account's score and is written to the account audit log with its note.
- **Rule builder**: numbers get `< <= > >= == != between`; picklists and yes / no get `== !=`.
- No currency metric exists for Acme, so Currency is named but not shown in use.

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`). The
  walkthrough ran against a scratch copy of `data/retentia.db` on a separate server (`:3310`); the live database was only
  ever opened read-only, the live server on `:3000` was not touched, and no app code was changed. In the copy only:
  Daniel got the demo password (from DEMO_PASSWORD), his profile was set to how Module 1 leaves it, and all sessions were cleared.
  The new metric, its edit and order, the refused delete and Redwood Clinics' two updates were all made on camera by the
  real app.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as the other modules). "Acme" is sent to
  the voice as "Ack-mee", "CSM" / "CSMs" / "NPS" / "CSV" are spelled out, " / " is read as "or" and "&" as "and"; the
  written script keeps the real words.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). Overlays drawn in the browser for the recording only: the cursor,
  the indigo focus frames and the popups of single-choice dropdowns (built from each dropdown's real options; the value is
  then really selected).
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised, then
  ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro, 0.9-second
  ramps, fading out over the final blank slate).

## QA (last build, `qa/qa-report.json`)

- 518.2 s, 1920x1080 30 fps H.264 High + AAC 48 kHz stereo; 0 browser console errors or failed requests.
- Loudness: final -16.3 LUFS integrated, true peak -4.0 dBFS; voice stem -16.1 LUFS; music under the voice -40.3 dB mean,
  on the cards -22.3 dB (voice 24.0 dB above the ducked music, swell +18.0 dB). Roles & Business Units for comparison:
  -16.3 LUFS, 23.9 dB and +18.0 dB; Module 2: -16.3 LUFS, 23.4 dB and +19.7 dB.
- Key frames for every scene, card, outro and the blank slate are in `qa/frames/`.

## Rebuild

From `retentia/` (PowerShell). The walkthrough changes the scratch copy, so start from a fresh one every time (stop the
`:3310` server first, because it holds the copy open):

```powershell
node docs/videos/module-metric-registry/prepare-scratch-db.cjs "$env:TEMP\retentia-mmr\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-mmr\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3310
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3310"; node docs/videos/module-metric-registry/build-module-metric-registry.mjs
```

- Re-record one scene: `$env:SCENES="4"` (the other scenes are replayed off camera so the app state matches, so this still
  needs a fresh scratch copy).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`. Re-render the cards too: `$env:ONLY="cards"`.
- Rewrite the timed script afterwards: `node docs/videos/module-metric-registry/write-script-md.mjs`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
