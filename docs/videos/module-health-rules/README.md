# Module 9 · Health Rules

`module-health-rules.mp4`: 1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo. A standalone file, not joined to the
other modules.
Same voice, cards, music mix and edges as Modules 1, 1B, 2, 4, 5, Users & Access, Roles & Business Units and Metric
Registry: a 2-second fade straight into Scene 1, 4-second section cards between scenes, and a 4-second outro card that
fades into a 2-second blank `#0F172A` slate, so the modules can be played end to end. The cards say "Module 9 · Health
Rules" (the page after Metric Registry, which is Module 8, in sidebar order); set `MODULE_NUMBER` and run with
`ONLY=cards` to change it.

| File | What it is |
| --- | --- |
| `module-health-rules.mp4` | The finished module |
| `narration-script.md` | Readable voiceover script with each line's start time in the video |
| `narration.mjs` | The same script as data: edit lines here, then rebuild (only changed lines are re-voiced) |
| `scenes/scene-1.mp4` … `scene-4.mp4` | Each scene on its own, with its own narration (no music) |
| `scenes/scene-N.cues.json` | When each narration line starts inside that scene |
| `cards/card-01.mp4` … `card-03.mp4`, `cards/card-outro.mp4` | The 4-second section cards and outro (silent) |
| `audio/*.mp3` | One voice clip per narration line |
| `qa/` | Key frames, loudness and ducking measurements, timeline, browser console check |
| `build-module-health-rules.mjs` | Rebuilds everything (same pipeline as Metric Registry; only the storyboard differs) |
| `prepare-scratch-db.cjs` | Makes the scratch database copy the walkthrough runs against |
| `write-script-md.mjs` | Rewrites `narration-script.md` with the start times from the last build |

## Storyboard

| # | Section card | What happens |
| --- | --- | --- |
| 1 | (fade in) | Daniel Ortiz, Company Admin, signs in and opens **Health Rules**: the header line (every account starts at 100; fired rules add or deduct points; Green ≥ 70, Amber ≥ 40, else Red; a rule flag can force Amber / Red; missing data never fires a condition); the six Acme rules, each written as `IF … → points & Flag`, with "fires on N account(s)"; Renewal at risk in detail (renewal ≤ 90 days AND (adoption < 50 % OR sentiment At-Risk OR Detractor), −30 and Flag Red, fires on 3); the five one-check rules |
| 2 | 01 · Building a New Rule | **New rule** "Adoption slipping with warning signs": Points −15 (plus numbers add points), Flag Amber, Active; Match AND; Adoption (%) with the number comparators shown (`< <= > >= == != between`), < 65; **+ nested group** (flips to OR): Open Escalations >= 1, **+ condition** NPS < 25; the preview line "→ -15 points & Flag Amber"; **Add rule** → "Rule saved. 7 account score(s) recalculated."; the new row fires on 4 accounts |
| 3 | 02 · How Rules Change Scores | Accounts: Tidewater Energy Green 100 → Amber 85; Media Scale (adoption 0 %) not caught, because it has no open escalations and NPS 100; Tidewater's Health score explained: 100, the new rule −15 with its condition, final 85, score band Green but rule flag Amber → Status Amber; Score history |
| 4 | 03 · Editing, Pausing & Removing Rules | Health Rules: **Edit** opens the builder in the row; Flag → No flag → **Save rule** (row now ends "−15 pts"); **Deactivate** → greyed out, "(inactive)", fires on 0, button now Activate; **Delete** (two clicks) removes it; Company Audit Log (said, not opened); **Recalculate All Scores** → "Recalculated 7 account(s)."; wrap-up pointing to Scoring & Schedule; outro and blank slate |

### What the narration is based on

Everything shown is the product as built (`app/w/admin/rules/page.tsx`, `components/rule-builder.tsx`,
`components/rule-row.tsx`, `app/actions/config.ts`, `app/actions/accounts.ts`, `lib/scoring.ts`, `lib/metric-utils.ts`,
`app/w/accounts/[id]/page.tsx`, `app/w/accounts/page.tsx`):

- **Scoring** (`lib/scoring.ts`): base score + points of every *active* rule whose condition is true, kept between 0 and
  100; band Green ≥ `green_min`, Amber ≥ `yellow_min`, else Red; the status is the worse of the band and the worst flag
  of the fired rules.
- **Conditions** (`lib/metric-utils.ts`): a group matches AND (all) or OR (any) of its conditions and nested groups (the
  builder allows nesting up to four levels); numbers get `< <= > >= == != between`, dropdown and yes / no metrics get
  `== !=`; a metric with no stored value never makes a condition true.
- **Saving** (`saveRuleAction`) checks the name, points (a number up to ±1000), flag and every condition (a number, both
  bounds for between, an allowed option), then recalculates every account in the company and writes `rule.save` to the
  Company Audit Log. Deactivate / Activate and Delete (two-click confirm) also recalculate and are audited.
- **"fires on N account(s)"** counts the accounts whose stored score explanation includes the rule, so an inactive rule
  shows 0.
- **Recalculate All Scores** re-scores every account and reports how many.
- The base score and the Green / Amber cut-offs live on Scoring & Schedule (named in the wrap-up, not shown).

## How it was made

- Demo tenant **Acme Cloud Corp** (fictional). Company Admin **Daniel Ortiz** (`daniel.ortiz@acmecloud.demo`). The
  walkthrough ran against a scratch copy of `data/retentia.db` on a separate server (`:3320`); the live database was only
  ever opened read-only, the live server on `:3000` was not touched, and no app code was changed. In the copy only:
  Daniel got the demo password (from DEMO_PASSWORD), his profile was set to how Module 1 leaves it, and all sessions were cleared.
  The new rule, its edit, deactivation and deletion, and the recalculations were all made on camera by the real app.
- Voice: Microsoft Edge neural TTS, `en-US-JennyNeural`, speaking rate -9% (same as the other modules). "Acme" is sent to
  the voice as "Ack-mee", "NPS" / "CSV" / "CSM" are spelled out, " / " is read as "or" and "&" as "and"; the written
  script keeps the real words.
- Picture: Playwright drives Chromium at 1920x1080; frames come from the DevTools screencast (JPEG q95, real timestamps)
  and are encoded at a constant 30 fps (x264 CRF 16). Overlays drawn in the browser for the recording only: the cursor,
  the indigo focus frames and the popups of single-choice dropdowns (built from each dropdown's real options; the value is
  then really selected).
- Music: `docs/paulyudin-business-508964.mp3`, edge silence trimmed, looped with 3-second crossfades, normalised, then
  ridden by the Module 1 volume envelope (duck 0.085 under the voice, swell 0.70 on each card and the outro, 0.9-second
  ramps, fading out over the final blank slate).

## QA (last build, `qa/qa-report.json`)

- 473.9 s (7 min 54 s), 1920x1080 30 fps H.264 High + AAC 48 kHz stereo; 0 browser console errors or failed requests.
- Loudness: final -16.3 LUFS integrated, true peak -4.1 dBFS; voice stem -16.1 LUFS; music under the voice -39.5 dB mean,
  on the cards -22.8 dB (voice 23.2 dB above the ducked music, swell +16.7 dB). Metric Registry for comparison:
  -16.3 LUFS, 24.0 dB and +18.0 dB; Module 2: -16.3 LUFS, 23.4 dB and +19.7 dB.
- Key frames for every scene, card, outro and the blank slate are in `qa/frames/`.
- The app's own preview line under the rule builder says "Flag Yellow" for an Amber flag (everywhere else it says Amber),
  so the narration says "plus the flag" there rather than naming the colour. App code was left unchanged.

## Rebuild

From `retentia/` (PowerShell). The walkthrough changes the scratch copy, so start from a fresh one every time (stop the
`:3320` server first, because it holds the copy open):

```powershell
node docs/videos/module-health-rules/prepare-scratch-db.cjs "$env:TEMP\retentia-mhr\data\retentia.db"
```

```powershell
$env:RETENTIA_DB_PATH="$env:TEMP\retentia-mhr\data\retentia.db"; node node_modules/next/dist/bin/next start -p 3320
```

Then in a second window:

```powershell
$env:BASE_URL="http://localhost:3320"; node docs/videos/module-health-rules/build-module-health-rules.mjs
```

- Re-record one scene: `$env:SCENES="3"` (the other scenes are replayed off camera so the app state matches, so this still
  needs a fresh scratch copy).
- Only re-mix (music, levels, cards order): `$env:ONLY="assemble"`. Re-render the cards too: `$env:ONLY="cards"`.
- Rewrite the timed script afterwards: `node docs/videos/module-health-rules/write-script-md.mjs`.
- The app needs a current production build (`node node_modules/next/dist/bin/next build`).
