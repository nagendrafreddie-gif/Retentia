# Module 7 · Roles & Business Units

`module-roles-business-units.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo, about 8 min 20 s. A standalone
file, not joined to the other modules.
Same voice, cards, music mix and edges as Modules 1, 1B, 2, 4, 5 and Users & Access: a 2-second fade straight into Scene 1,
4-second section cards between scenes, and a 4-second outro card that fades into a 2-second blank `#0F172A` slate, so the
modules can be played end to end. The cards say "Module 7 · Roles & Business Units" (the page after Users & Access, which is
Module 6, in sidebar order); set `MODULE_NUMBER` and run with `ONLY=cards` to change it.

| File | What it is |
| --- | --- |
| `module-roles-business-units.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-5.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-04.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check |
| `build-module-roles-business-units.mjs` | Rebuilds everything (same pipeline as Users & Access; only the storyboard differs) |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Roles & Business Units**: the page's two lists (internal teams and job titles) and what they feed; the three units (Enterprise, Mid-Market, Small-Medium) with their Users and Accounts counts; the blue note that a customer's parent company and its branches are a **Parent / Child account hierarchy**, set on the account, not a business unit; the four roles with their user counts |
| 2 | 01 · Building Out Your Teams | **Add unit**: Healthcare Pod, Parent unit Mid-Market, Country Any, Industry / sector Healthcare → "Added 1 business unit(s) under Mid-Market."; the pod sits under Mid-Market with a Healthcare tag; **Edit** on Mid-Market: its Parent unit list offers only Top level, Enterprise and Small-Medium (not itself or its sub-unit); Country United States → Save unit; the pod shows "United States (inherited)" |
| 3 | 02 · Placing Accounts in a Unit | Accounts › Redwood Clinics (owner Aisha Patel, unit Mid-Market) › **Edit account** › Internal Business Unit (separate from the Customer account hierarchy box) = Healthcare Pod › Save → "Saved 1 change(s). Score recalculated."; the header reads Healthcare Pod; back on Roles & Business Units: Healthcare Pod 1 account, Mid-Market 2 and "3 incl. sub-units"; **Dashboard**: Health & risk by internal business unit lists Healthcare Pod under Mid-Market; filter Internal business unit = Mid-Market → "3 account(s) in your view · Mid-Market incl. sub-units" |
| 4 | 03 · Roles: Your Job Titles | Roles: add "Team Lead, Onboarding Specialist" → "Added 2 role(s)."; rename CS Intern → CS Associate ("Renamed.", Reb Dol's 1 user carries over); **Delete** clicked once shows "Click again to confirm" and is left alone; the footer note on what deleting does; Accounts › Any owner role = CSM → 6 accounts (Marcus Webb's and Aisha Patel's); roles do not change access |
| 5 | 04 · Business Units & Who Sees What | Users & Access › Marcus Webb (CSM, Enterprise) › **Additional access** › Extra Business Units = Mid-Market › Save → "Additional access saved: 1 business unit(s), 0 account(s)."; Daniel signs out, Marcus signs in: no Company Admin menu, Accounts shows 6 (his 3 Enterprise + Lumen Edu Group, Polaris Media and Redwood Clinics, the last via the Healthcare Pod sub-unit); wrap-up; outro and blank slate |

### What the narration is based on

Everything shown is the product as built (`app/w/admin/org/page.tsx`, `app/actions/org.ts`, `lib/bu.ts`, `lib/scope.ts`,
`components/account-modal.tsx`, `app/w/accounts/page.tsx`, `app/w/dashboard/page.tsx`, `app/w/admin/users/[id]/page.tsx`):

- **Business units are internal.** They are the company's own teams, nestable to any depth through Parent unit, each with
  an optional country (sub-units without one inherit the nearest ancestor's) and an industry / sector tag. A customer's
  own group structure is the Parent / Child account hierarchy on each account; the page, the account dialog and the
  Dashboard panel all say so, and so does the narration.
- **Sub-units roll up** everywhere: the Users / Accounts "incl. sub-units" counts, the Accounts and Dashboard unit filters
  (`buSubtreeSql`), and unit access grants (`accountScope`: a granted unit includes all units beneath it).
- **No loops**: the Edit form's Parent unit list leaves out the unit and its sub-units, and `updateBuAction` refuses a
  cycle anyway.
- **Roles are labels.** Add (comma separated), Rename, Delete (two-click confirm). Used in dropdowns and the Accounts
  owner-role filter; they grant nothing. There are no custom permission sets in the product, so none are shown.
- **Deleting** a role or unit clears it from users and accounts (never deletes them); a deleted unit's sub-units move up
  to its parent. Said, not done on camera.
- Every create / rename / update / delete and every access change is written to the Company Audit Log (said, not shown;
  Users & Access shows the log).

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`), CSM
  **Marcus Webb** (`marcus.webb@acmecloud.demo`). The walkthrough ran against a scratch copy of `data/retentia.db` on a
  separate server (`:3300`); the live database was only ever opened read-only, and no app code was changed. In the copy
  only: Daniel and Marcus got the demo password (from DEMO_PASSWORD), Daniel's profile was set to how Module 1 leaves it, and all
  sessions were cleared. The new unit, the country, the account move, the roles and Marcus's grant were all made on
  camera by the real app.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as the other modules). "Acme" is sent to
  the voice as "Ack-mee", "CSM" / "CSMs" / "CS" / "CXO" are spelled out, " / " is read as "or" and "&" as "and"; the
  written script keeps the real words.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). Overlays drawn in the browser for the recording only: the cursor,
  the indigo focus frames and the popups of single-choice dropdowns (built from each dropdown's real options; the value is
  then really selected).
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised, then
  ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro, 0.9-second
  ramps, fading out over the final blank slate).

## QA (last build, `qa/qa-report.json`)

- 500.2 s, 1920x1080 30 fps H.264 High + AAC 48 kHz stereo; 0 browser console errors or failed requests.
- Loudness: final -16.3 LUFS integrated, true peak -4.0 dBFS; voice stem -16.1 LUFS; music under the voice -40.3 dB mean,
  on the cards -22.3 dB (voice 23.9 dB above the ducked music, swell +18.0 dB). Users & Access for comparison: -16.3 LUFS,
  25.2 dB and +18.5 dB; Module 2: -16.3 LUFS, 23.4 dB and +19.7 dB.
- Key frames for every scene, card, outro and the blank slate are in `qa/frames/`.

## Rebuild

From `retentia/` (PowerShell). The walkthrough changes the scratch copy, so start from a fresh one every time (stop the
`:3300` server first, because it holds the copy open):

```powershell
node docs/videos/module-roles-business-units/prepare-scratch-db.cjs "$env:TEMP\retentia-mrbu\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-mrbu\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3300
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3300"; node docs/videos/module-roles-business-units/build-module-roles-business-units.mjs
```

- Re-record one scene: `$env:SCENES="3"` (the other scenes are replayed off camera so the app state matches, so this still
  needs a fresh scratch copy).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`. Re-render the cards too: `$env:ONLY="cards"`.
- Rewrite the timed script afterwards: `node docs/videos/module-roles-business-units/write-script-md.mjs`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
