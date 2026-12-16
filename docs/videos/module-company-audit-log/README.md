# Module 11 · Company Audit Log

`module-company-audit-log.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo. A standalone file, not joined to the
other modules.
Same voice, cards, music mix and edges as Modules 1, 1B, 2, 4, 5, Users & Access, Roles & Business Units, Metric Registry,
Health Rules and Scoring & Schedule: a 2-second fade straight into Scene 1, 4-second section cards between scenes, and a
4-second outro card that fades into a 2-second blank `#0F172A` slate, so the modules can be played end to end. The cards
say "Module 11 · Company Audit Log" (the page after Scoring & Schedule, which is Module 10, and the last page in the
sidebar); set `MODULE_NUMBER` and run with `ONLY=cards` to change it.

| File | What it is |
| --- | --- |
| `module-company-audit-log.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-5.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-04.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check |
| `build-module-company-audit-log.mjs` | Rebuilds everything (same pipeline as Scoring & Schedule; only the storyboard differs) |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Company Audit Log** (last in the menu); the subtitle (user, configuration, account and metric changes, latest 500); the search box and the one table, newest first |
| 2 | 01 · Reading an Entry | The five columns (When, Actor, Account, Action, Details); Daniel's own entries: profile picture, Reb Dol's access, **Media Scale** created (account link, every starting value), recalculate all scores, user / role / business unit created, password changed ("Changed own password", the password is never written down); the amber **Super Admin (inspecting)** rows (Marcus Webb's password reset); the original import (one `import.complete` entry, then one `account.import` entry per account) |
| 3 | 02 · Searching the Log | The search looks in the action, the details and the user's email; "password" → 3 entries; "superadmin" → 14 entries, all tagged; empty search → all 23 again |
| 4 | 03 · Watching a Change Appear | Accounts → Polaris Media → Customer Sentiment **update**: Advocate → Positive, note "Quarterly review call: happy, asked about pricing", Save → "Updated."; still Green 100 (no rule fires); Company Audit Log: the new `account.metric.update` entry at the top with the note |
| 5 | 04 · Following One Account's History | The Polaris Media link → the account page's **Account audit log** (today's change above the import); Customer Sentiment put back to Advocate with the note "Demo change put back" → its own new entry; Company Audit Log shows both at the top; wrap-up; outro and blank slate |

### What the narration is based on

Everything shown is the product as built (`app/w/admin/audit/page.tsx`, `components/audit-table.tsx`, `lib/audit.ts`,
the `audit()` calls in `app/actions/*.ts`, `app/w/accounts/[id]/page.tsx`, `components/inline-metric.tsx`):

- **Who can open it:** Company Admins only (`requireTenantAdmin`).
- **What is listed:** the latest 500 company-scope entries for this company, newest first. Columns: When, Actor (email;
  an amber "Super Admin (inspecting)" tag when the platform owner acted inside the workspace), Account (link, or a dash),
  Action (a short code), Details (written out from the stored JSON or text).
- **Search:** one box; matches the action, the details or the actor's email (not the Account column). An empty search
  shows everything again.
- **What writes an entry:** users (create, edit, access grants, enable / disable, password reset, offboarding),
  roles and business units, metrics, health rules (save, delete, on / off), Scoring & Schedule, accounts (create, edit,
  delete), imports (one per file, one per account), inline metric updates (with the optional note, also when a value is
  only confirmed), Recalculate All Scores, your own profile, picture and password. Passwords are never written down.
- **Account audit log:** the bottom of each account page lists the entries for that account only (latest 100).

### Asked for in the brief but not built (so not shown)

The brief mentioned filters, search, pagination, detail views and export. Only **search** exists. Retentia does not have:

- filters (by user, action type, account or date range);
- pagination: the page shows the latest 500 entries and nothing older;
- a detail view: everything is in the row (the Details column wraps long text);
- export (CSV or otherwise);
- any way to edit or delete an entry from the app.

Sign-ins and page views are not recorded either: only changes. The narration says this plainly in the wrap-up.
The Platform Audit Log (Super Admin only) is a separate page and not part of this module.

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`). The
  walkthrough ran against a scratch copy of `data/retentia.db` on a separate server (`:3340`); the live database was only
  ever opened read-only, the live server on `:3000` was not touched, and no app code was changed. In the copy only:
  Daniel got the demo password (from DEMO_PASSWORD), his profile was set to how Module 1 leaves it, and all sessions were cleared.
  The two Customer Sentiment changes (and their audit entries) were made on camera by the real app.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as the other modules). "Acme" is sent to
  the voice as "Ack-mee", "superadmin" as "super admin", " / " is read as "or" and "&" as "and"; the written script keeps
  the real words.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). Overlays drawn in the browser for the recording only: the cursor,
  the indigo focus frames and the popup of the Customer Sentiment dropdown (built from its real options; the value is
  then really selected).
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised, then
  ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro, 0.9-second
  ramps, fading out over the final blank slate).
- Times in the When column are shown in the server's local time; the two new entries carry the recording time.

## QA (last build, `qa/qa-report.json`)

- 404.9 s (6 min 45 s), 1920x1080 30 fps H.264 High + AAC 48 kHz stereo; 0 browser console errors or failed requests.
- Loudness: final -16.4 LUFS integrated, true peak -4.2 dBFS; voice stem -16.1 LUFS; music under the voice -40.2 dB mean,
  on the cards -22.6 dB (voice 24.0 dB above the ducked music, swell +17.6 dB). Scoring & Schedule for comparison:
  -16.2 LUFS, 24.1 dB and +17.9 dB; Health Rules: -16.3 LUFS, 23.2 dB and +16.7 dB.
- Key frames for every scene, card, outro and the blank slate are in `qa/frames/`: all text crisp at 1080p, no clipped
  UI, focus frames on screen. The longest silent stretch where an action runs past its line is 3.0 s (typing the search
  and putting the value back).
- No app behaviour problems found while recording.

## Rebuild

From `retentia/` (PowerShell). The walkthrough changes the scratch copy, so start from a fresh one every time (stop the
`:3340` server first, because it holds the copy open):

```powershell
node docs/videos/module-company-audit-log/prepare-scratch-db.cjs "$env:TEMP\retentia-mcal\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-mcal\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3340
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3340"; node docs/videos/module-company-audit-log/build-module-company-audit-log.mjs
```

- Re-record one scene: `$env:SCENES="4"` (the other scenes are replayed off camera so the app state matches, so this still
  needs a fresh scratch copy).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`. Re-render the cards too: `$env:ONLY="cards"`.
- Rewrite the timed script afterwards: `node docs/videos/module-company-audit-log/write-script-md.mjs`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
- `prepare-scratch-db.cjs` refuses to run if Acme's audit log no longer matches the entries the narration describes
  (for example after new changes in the live workspace); the script and the expected list then need updating.
