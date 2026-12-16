# Module 3 · Accounts

`module-accounts.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo. A standalone file, not joined to the other
modules.
Same voice, cards, music mix and edges as Modules 1, 1B, 2, 4, 5 and the admin modules (Users & Access to Company Audit
Log): a 2-second fade straight into Scene 1, 4-second section cards between scenes, and a 4-second outro card that fades
into a 2-second blank `#0F172A` slate, so the modules can be played end to end. The cards say "Module 3 · Accounts"
(Accounts sits between Dashboard and Digest in the menu, the gap in the numbering); set `MODULE_NUMBER` and run with
`ONLY=cards` to change it.

| File | What it is |
| --- | --- |
| `module-accounts.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-7.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-06.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check, the real exported .xlsx |
| `build-module-accounts.mjs` | Rebuilds everything (same pipeline as Company Audit Log; only the storyboard differs) |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Accounts**: "7 account(s) in your view" (admins see all; others see their own, their team's and granted accounts), the Export / Recalculate All Scores / New account buttons, the columns (Health, Owner, Internal unit, Renewal, then one per metric), riskiest first |
| 2 | 01 · Finding the Right Accounts | The filter bar; search "media" → 2; Clear; Red + owner Aisha Patel → Redwood Clinics and Lumen Edu Group; **Export .xlsx** of exactly those rows (real file in `qa/export-red-aisha.xlsx`); Clear; Renewing ≤ 30 days → Redwood Clinics only; Clear |
| 3 | 02 · Reading an Account's Health Score | Lumen Edu Group: owner, unit, renewal with days left; **Health score explained**: start 100, "Renewal at risk" −30 with Flag Red and its IF reason, final 70, band Green but flag Red → status Red; Score history (100 → 85 → Red 70); Metrics table (value, type, who may update, last updated via import, Stale tag) |
| 4 | 03 · Updating an Account | "update" next to Adoption: 44 → 55 with the note "Training sessions completed" → "Updated."; no rules fired, Green 100; new Score history line; the Account audit log entry with the note |
| 5 | 04 · Building a Customer Family | Polaris Media → Edit account → children categorized by **Geography** → Save; New account **Polaris Media Germany**: Child of Polaris Media, owner defaulted to the parent's (Aisha Patel), segment Germany, Mid-Market, renewal 30 Jun 2027 (Days to Renewal auto-filled), Adoption 35 %, Positive, sponsor Yes, ARR $120,000 → Amber 80 (Low adoption); **Polaris Media UK**: Child, United Kingdom, owner Reb Dol (Exception CSM warning), renewal 31 Mar 2027, Adoption 72 %, Positive, ARR $85,000 → banner with the Exception CSM tag |
| 6 | 05 · Viewing the Family Roll-Up | Polaris Media's **Account Family Roll-Up**: combined ARR $515K (parent $310K, children $205K), ARR-weighted family health Green 95 (2 Green, 1 Amber), earliest family renewal (UK), child accounts and CSMs; slices United Kingdom → All → Amber; the list: Parent tag, nested children with segment and Exception CSM tags; hierarchy filter Child → 2; Parent family filter Polaris Media (3); **Show Family Roll-Up** column |
| 7 | 06 · Handing Over & Housekeeping | Polaris Media owner Aisha Patel → Marcus Webb with "Also update child accounts that currently share this CSM" → "Saved 2 change(s)": Germany follows, the UK exception stays with Reb Dol; **Recalculate All Scores** → 9 accounts; **Delete** Polaris Media UK (two clicks) → back to the list, Polaris Media has 1 child; wrap-up; outro and blank slate |

### What the narration is based on

Everything shown is the product as built: `app/w/accounts/page.tsx` (list, filter bar, roll-up toggle),
`app/w/accounts/[id]/page.tsx` (account record, family section), `components/account-modal.tsx` (create / edit,
hierarchy, CSM inheritance and cascade), `components/inline-metric.tsx`, `app/actions/accounts.ts`, `lib/queries.ts`
(filters, risk order), `lib/hierarchy.ts` (two-level hierarchy, ARR-weighted family health), `lib/scoring.ts`
(base score, rules, band, flags) and `app/api/accounts/export/route.ts`.

- **Who sees what:** Company Admins see every account; other users see their own, their reporting line's and any
  granted accounts. Company Admins and people leaders can create and edit accounts; others get "Update fields" for the
  fields they may change. **Delete** and **Recalculate All Scores** are Company Admin only.
- **Filters:** name search, status (incl. Not scored), owner (incl. Unassigned), hierarchy type, parent family (shown once
  a family exists), internal unit (rolls up sub-units), renewal window (30 / 60 / 90 days and the company's own) and
  owner role. Export .xlsx downloads the filtered rows with every metric plus Parent, Segment and Hierarchy Type columns.
- **Score:** starts at the company's base score (100), adds every active rule that fires, clamps to 0–100, takes the
  band (Green ≥ 70, Amber ≥ 40) and the worst rule flag; the worse of the two is the status. A metric update re-scores the
  account at once and writes an audit entry (with the optional note).
- **Hierarchy:** two levels. A child's CSM defaults to the parent's; a different CSM is flagged as an "Exception CSM"
  and the parent owner still sees the child. Changing a parent's CSM can carry along children that shared the old CSM.
  Deleting an account removes its values and history; its audit entries stay.

### Not built (so not shown)

There is no bulk edit or bulk delete, no merge, no account notes or tasks beyond the metric note in the audit log, no
saved views, no column chooser or sorting by column (the list is always in risk order), and no undo for a delete.

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`). The
  walkthrough ran against a scratch copy of `data/retentia.db` on a separate server (`:3350`); the live database was only
  ever opened read-only, the live server on `:3000` was not touched, and no app code was changed. In the copy only:
  Daniel got the demo password (from DEMO_PASSWORD) and his Module 1 profile; Acme got an **ARR** currency metric (Import / Admin
  only) with a sample value per account, so the family roll-up has revenue to add up (Module 5 adds the same metric);
  a few weeks of earlier score history (the readings Module 4 uses); all sessions were cleared. Every change in the
  video was made on camera by the real app.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as the other modules). "Acme" is sent to
  the voice as "Ack-mee", "ARR" as "A R R", "CSM" as "C S M", "UK" as "U K"; the written script keeps the real words.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). Overlays drawn in the browser for the recording only: the cursor,
  the indigo focus frames, the popups of native dropdowns (built from their real options; the value is then really
  selected) and the download bubble (name and size of the real file the server sent).
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised, then
  ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro, 0.9-second
  ramps, fading out over the final blank slate).

## QA (last build, `qa/qa-report.json`)

- 834.9 s (13 min 55 s), 1920x1080 30 fps H.264 High + AAC 48 kHz stereo, 48 MB; 0 browser console errors or failed
  requests.
- Loudness: final -16.3 LUFS integrated, true peak -4.3 dBFS; voice stem -16.1 LUFS; music under the voice -40.1 dB mean,
  on the cards -22.8 dB (voice 23.6 dB above the ducked music, swell +17.3 dB). Company Audit Log for comparison:
  -16.4 LUFS, 24.0 dB and +17.6 dB.
- Key frames for every scene, card, outro and the blank slate are in `qa/frames/`: text crisp at 1080p, no clipped UI,
  modal fully on screen. The longest quiet stretches inside a scene, where the action runs on past its line, are 7–10 s
  in Scene 6 (choosing and applying the hierarchy and family filters) and 7 s in Scene 5 (filling in the UK office).

### App issue found while recording (not fixed)

On the Accounts list, **Clear** is a client-side link: the list resets, but the filter dropdowns keep showing the old
choices, and the next **Filter** silently re-applies them (e.g. after Red + Aisha Patel → Clear → "Renewing ≤ 30 days",
the result is still limited to Red and Aisha). The video shows the bar as the cleared URL describes it (every dropdown
back on "All …", set by the recording script only). Likely fix: give the filter `<form>` a `key` that changes with the
query string (same pattern as the 2026-12-14 profile-select fix).

## Rebuild

From `retentia/` (PowerShell). The walkthrough changes the scratch copy, so start from a fresh one every time (stop the
`:3350` server first, because it holds the copy open):

```powershell
node docs/videos/module-accounts/prepare-scratch-db.cjs "$env:TEMP\retentia-macc\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-macc\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3350
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3350"; node docs/videos/module-accounts/build-module-accounts.mjs
```

- Re-record one scene: `$env:SCENES="4"` (the other scenes are replayed off camera so the app state matches, so this still
  needs a fresh scratch copy).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`. Re-render the cards too: `$env:ONLY="cards"`.
- Rewrite the timed script afterwards: `node docs/videos/module-accounts/write-script-md.mjs`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
- The renewal-window step expects Redwood Clinics (renews 11 Jan 2027) to be the only account renewing within 30 days,
  which holds until 11 Jan 2027 (from 27 Dec 2026, Bluefin Logistics joins it and the narration needs a change).
