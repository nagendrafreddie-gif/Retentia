# Module 6 · Users & Access

`module-users-access.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo, about 8 min 23 s (26.7 MB). A standalone
file, not joined to the other modules.
Same voice, cards, music mix and edges as Modules 1, 1B, 2, 4 and 5: a 2-second fade straight into Scene 1, 4-second
section cards between scenes, and a 4-second outro card that fades into a 2-second blank `#0F172A` slate, so the modules
can be played end to end. The cards say "Module 6 · Users & Access" (the module after Import Excel / CSV, in sidebar order);
set `MODULE_NUMBER` and run with `ONLY=cards` to change it.

| File | What it is |
| --- | --- |
| `module-users-access.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-5.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-04.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check |
| `build-module-users-access.mjs` | Rebuilds everything |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Users & Access** under Company Admin: seats in use (7 of 20, Growth plan); the **Reporting hierarchy** (Thomas Grant › Elena Park › Aisha Patel, Marcus Webb, Reb Dol); the Admin badges; each line's accounts, reports and extra access; how the hierarchy decides who sees which accounts |
| 2 | 01 · Adding a New Team Member | **Add user**: Priya Shah, priya.shah@acmecloud.demo, Role CSM, Business Unit Mid-Market, Designation, Country, Reports to Elena Park, password left blank, Company Admin unticked → "User created … temporary password: …"; seats 8 of 20; Priya appears under Elena |
| 3 | 02 · Reporting Lines & Extra Access | Priya's page: the summary line (owns 0, 0 direct reports, sees 0 via hierarchy), Active, **Disable (no transfer)** and **Reset password** (pointed at, not used), **Profile & reporting line** (loop protection, Company Admin), **Additional access**: business units (sub-units included) or specific accounts; Bluefin Logistics granted → "Additional access saved: 0 business unit(s), 1 account(s)." |
| 4 | 03 · Offboarding & Handing Over Customers | Aisha Patel's page (owns 3 accounts) → **Offboarding**: Successor Priya Shah, Also move additional access, Disable Aisha afterwards → **Transfer & offboard** → "Transferred 3 account(s) and 0 direct report(s) to Priya Shah; Aisha Patel disabled."; the list (Aisha crossed out + Disabled, Priya 3 accts · 1 extra access, 7 of 20 seats); **Company Audit Log** (`user.create`, `user.access_grants.set`, `user.offboard_transfer`) |
| 5 | 04 · Access Rules in Action | Daniel signs out; Priya signs in with her temporary password: no Company Admin menu, Overview counts 4 accounts (Aisha's 3 + Bluefin Logistics), Accounts lists the same 4; typing `/w/admin/users` sends her back to the Overview; she signs out; Aisha's sign-in is refused ("This user is disabled. Contact your company admin."); wrap-up; outro and blank slate |

### What the narration is based on

Everything shown is the product as built (`app/w/admin/users/page.tsx`, `app/w/admin/users/[id]/page.tsx`,
`app/actions/org.ts`, `lib/scope.ts`, `lib/auth.ts`, `app/actions/auth.ts`):

- **Who sees what** (`lib/scope.ts`): a person sees the accounts they own, every account owned by anyone below them in the
  reporting line (any depth), accounts in extra business units granted to them (a granted unit includes its sub-units),
  accounts granted one by one, and the child accounts of parent accounts that they or their team own. Company Admins see
  the whole company. The video shows the first three in action (Priya: 3 owned + 1 granted = 4).
- **Roles are labels.** A user's Role comes from Roles & Business Units and is used in filters (Accounts › owner role);
  it does not change access. The narration says so.
- **Admin pages** call `requireTenantAdmin()`, which sends anyone who is not a Company Admin to `/w` (the Overview): shown
  with Priya typing the Users & Access address.
- **Seats**: only active users count; adding or re-enabling a user is refused at the plan's seat limit (said, not shown).
- **Disable / Reset password** both end the person's sessions at once; a disabled person's sign-in returns "This user is
  disabled. Contact your company admin." (shown with Aisha). Admins cannot disable themselves or remove their own admin
  flag (not shown).
- **Offboarding** moves owned accounts and direct reports in one transaction, optionally moves extra access and disables
  the leaver, and writes one `user.offboard_transfer` audit entry.
- There is no invitation e-mail, no forced password change at first sign-in, no custom permission sets and no delete
  button for users in the product, so the video shows none of these. The generated temporary password is shown on screen
  for the admin to pass on; Priya can change it in My profile.

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`). The
  walkthrough ran against a scratch copy of `data/retentia.db` on a separate server (`:3200`); the live database was only
  ever opened read-only, and no app code was changed. In the copy only: Daniel and Aisha Patel got the demo password
  the demo password (from DEMO_PASSWORD), Daniel's profile was set to how Module 1 leaves it (Male avatar 2, Head of Customer Success, United States),
  and all sessions were cleared. Priya Shah's creation, her extra access and Aisha's offboarding were done on camera by the
  real app.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as the other modules). "Acme" is sent to
  the voice as "Ack-mee", "CSM" as "C S M" and "&" as "and"; the written script keeps the real words.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). Overlays drawn in the browser for the recording only: the cursor,
  the indigo focus frames, the popups of the single-choice dropdowns (built from each dropdown's real options; the value
  is then really selected), and the address bar Priya types into (the page is then really opened at that address).
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised, then
  ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro, 0.9-second
  ramps, fading out over the final blank slate).

## QA (last build, `qa/qa-report.json`)

- 503.1 s, 1920x1080 30 fps H.264 High + AAC 48 kHz stereo; 0 browser console errors or failed requests.
- Loudness: final -16.3 LUFS integrated, true peak -4.0 dBFS; voice stem -16.1 LUFS; music under the voice -41.1 dB mean,
  on the cards -22.6 dB (voice 25.2 dB above the ducked music, swell +18.5 dB). Module 2 for comparison: -16.3 LUFS,
  23.4 dB and +19.7 dB.
- Key frames for every scene, card, outro and the blank slate are in `qa/frames/`.

## Rebuild

From `retentia/` (PowerShell). The walkthrough adds a user and offboards another, so start from a fresh scratch copy every
time (stop the `:3200` server first, because it holds the copy open):

```powershell
node docs/videos/module-users-access/prepare-scratch-db.cjs "$env:TEMP\retentia-mua\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-mua\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3200
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3200"; node docs/videos/module-users-access/build-module-users-access.mjs
```

- Re-record one scene: `$env:SCENES="3"` (the other scenes are replayed off camera so the app state matches, so this still
  needs a fresh scratch copy).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`. Re-render the cards too: `$env:ONLY="cards"`.
- Rewrite the timed script afterwards: `node docs/videos/module-users-access/write-script-md.mjs`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
