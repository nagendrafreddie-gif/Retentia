# Retentia: Multi-Tenant Customer Health Score & Early-Warning Platform

Runs 100% locally: Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + SQLite (better-sqlite3) + SheetJS (`@e965/xlsx`). No cloud services, no external email/Slack/webhooks.

## Run it locally (Windows / macOS / Linux)

Requirements: **Node.js 20.9+ (22 LTS recommended)**.

```bash
npm install          # installs deps (better-sqlite3 ships prebuilt Windows/macOS/Linux binaries)
npm run db:init      # creates data/retentia.db and seeds ONLY the Platform Super Admin
npm run dev          # http://localhost:3000
```

Production mode: `npm run build && npm start`.
Start over with an empty database: `npm run db:reset` (deletes `data/retentia.db`, then re-seeds the Super Admin).

**Seeded Platform Super Admin**: `superadmin@platform.io`. There is no built-in password: set `SUPERADMIN_PASSWORD`
before `db:init` (or before the first start), otherwise a one-time password is generated and printed once in the console.
At first sign-in the Super Admin must choose a new password and set up an authenticator app (multi-factor sign-in);
after that every Super Admin sign-in asks for the 6-digit code. Lost phone: run `node scripts/reset-superadmin-mfa.mjs` on the server.
Every other new account, and every admin password reset, also has to choose its own password at first sign-in.
Change the email and the platform brand name/domain in **Platform Settings** after first login.

The DB is also auto-created on first request, so `npm run dev` alone works.

## First-run walkthrough
1. Sign in as the Super Admin → **Companies** → onboard a company + its Company Admin (temporary password is shown once).
2. Optional: **Inspect workspace** to troubleshoot as that tenant (amber banner + "Exit to Platform Console"; every action is logged to the Platform Audit Log).
3. Sign in as the Company Admin → **Roles & Business Units** → **Users & Access** (reporting lines, extra access) → **Metric Registry** → **Import Excel / CSV** (or add accounts manually) → **Health Rules**.
4. Every user sees **Overview**, **Accounts** and **Digest & Action Report** scoped to their own visibility.

## Spec coverage
| Area | Where |
|---|---|
| Tenant isolation | Every query carries `tenant_id`; visibility SQL in `lib/scope.ts`; ids from forms are re-checked against the tenant |
| Platform Console | `/platform`: create/edit/suspend/activate companies, plan tier, seat limit, create/assign/revoke/disable/enable/reset Company Admins, inspect/impersonate, Platform Audit Log, Platform Settings |
| Super Admin protection | Super Admin lives outside every tenant (`tenant_id NULL`), so no Company Admin query can reach it |
| Unlimited hierarchy | `users.reports_to` self-reference + recursive CTE; loop prevention on edit; org tree view |
| Custom Roles / BUs | `/w/admin/org`; they feed user forms, account forms, import mapping and filters |
| Cross-scope access | Per-user extra Business Units and/or specific accounts (`/w/admin/users/[id]`), for leaders and CSMs alike |
| Offboarding | One-click "Transfer & offboard": moves book, direct reports, optionally access grants; disables; audited |
| Metric registry | `/w/admin/metrics`: name, type, format (%/#/$/picklist/boolean), direction, editable-by; starter set per new company |
| Excel/CSV import | `/w/admin/import`: browser-side parse, auto column matching, owner/BU value→dropdown mapping, create a metric from an unmapped column, create missing BUs, upsert by account name, auto-recalc |
| Template | "Download .xlsx Template", generated from the company's current metrics (with Guide + Users sheets) |
| Manual entry | New/Edit account modal; inline metric updates with optional note on Account Detail |
| Rule engine | `/w/admin/rules`: nested AND/OR groups, format-aware operators (`< <= > >= == != between`), points ± and Yellow/Red flags |
| Explainability | Account Detail: base score, each fired rule with delta and its condition, band vs flag, final status |
| Recalculation | "Recalculate All Scores" + automatic on import, manual edits, rule/metric/settings changes |
| Digest & Action Report | `/w/digest`: Red/Yellow and score drops vs period start (Daily/Weekly/Monthly), upcoming renewals, stale manual fields; `.xlsx` / `.csv` export |
| Audit | Company Audit Log (`/w/admin/audit`), per-account log, Platform Audit Log |

## Scoring model
`score = clamp(base + Σ points of fired rules, 0, max(100, base))`.
Band: Green ≥ green threshold, Yellow ≥ yellow threshold, else Red. A fired rule's flag can escalate (never improve) the status.
A condition on a metric with no value never fires. All thresholds are per-company in **Scoring & Schedule**.

## Permissions
- **Company Admin**: everything in the workspace.
- **People leaders** (anyone with direct reports): see their subtree, create/edit account records, assign owners within their subtree.
- **Individual contributors**: see own book + granted units/accounts; update metrics marked "CSM & Manager Updatable".

## Backups and restore

`npm run db:backup` writes `data/backups/backup-<India time>/` with a consistent copy of the database (safe while the app runs), the uploaded files and a manifest of checksums and row counts. It keeps the newest 30 (`RETENTIA_BACKUP_KEEP`).

- **Off this machine:** set `RETENTIA_BACKUP_COPY_TO` to a OneDrive / Google Drive synced folder or a network share and every backup is copied there too. A backup only on the same disk does not survive a disk failure or theft.
- **Prove it restores:** `npm run db:restore-test` checks the newest backup in a temporary folder (checksums, integrity, row counts) without touching the live data. It exits 1 if the backup is damaged.
- **Restore:** stop the app, then `node scripts/restore.mjs data/backups/<folder> --yes`. It tests the backup first and keeps the current database as `data/pre-restore-<time>.db`.
- **Schedule (Windows):** a daily task, for example `schtasks /Create /SC DAILY /ST 02:00 /TN "Retentia backup" /TR "cmd /c cd /d <app folder> && node scripts/backup.mjs && node scripts/restore-test.mjs"`. Check `data/backups/backup.log` for OK / FAILED lines.

## Project layout
`app/` routes and server actions (`app/actions/*`), `lib/` DB, auth, scoping, scoring, digest, `components/` UI, `scripts/init-db.mjs`, `lib/schema.sql`.

## Automated product demo video (pure Node.js)

Generates `retentia-product-demo.mp4` (1920x1080, H.264 CRF 18, AAC; ~5:30) with an `en-US-AvaNeural` voiceover.

```bash
npm install                        # includes msedge-tts, playwright, ffmpeg-static
npx playwright install chromium    # once: browser + the recorder's ffmpeg
npm run build && npm start         # app on http://localhost:3000 (keep running)
# in a second terminal:
npm run demo:video
```
What it does: runs `scripts/seed-demo.mjs` (rebuilds the demo tenants "Northstar Cloud" and "Helix Robotics" and writes
`demo-accounts-upload.xlsx`), voices each narration beat with Microsoft Edge TTS (needs internet), drives the app with
Playwright while recording, places every voice clip at the moment its on-screen action starts, then muxes with ffmpeg
and checks the duration is 5:00–6:00.

- Narration text: `scripts/demo-narration.mjs` (timing adapts automatically). Walkthrough actions: `walkthrough()` in `scripts/make-demo-video.mjs`.
- Env: `TARGET_SECONDS` (default 330), `HEADFUL=1` to watch it, `CHROME_PATH` to use an installed Chrome/Edge, `DEMO_EMAIL`/`DEMO_PASSWORD` if you changed the Super Admin login, `DEMO_TTS=silent` for an offline dry run, `MUX_ONLY=1` to re-mux the last recording.
- Re-running the seed wipes and recreates only the two demo tenants. Demo users get `DEMO_PASSWORD` if set, otherwise a one-time password printed by the seed; each must choose its own at first sign-in.
- Working files go to `.demo-build/` (narration clips are cached, so re-runs only re-voice changed lines).

### v2: PilotOpsAI-branded demo (`npm run demo:video:v2` → `retentia-product-demo-v2.mp4`)
Adds two animated PilotOpsAI infographic intro cards (crossfading into the live login), a PilotOpsAI closing card with
the sales CTA, and a persistent PilotOpsAI logo badge (bottom-right, 90% opacity) burned in with ffmpeg `overlay`.
Brand navy is sampled from the logo with an offscreen canvas (fallback `#0F172A`). Logo files in the project root:
`pilotopsai-logo.png` (navy text, light backgrounds) and `pilotopsai-logo-white.png` (white text, dark backgrounds);
override with `LOGO_PATH` / `LOGO_WHITE_PATH`. Narration lives in `scripts/demo-narration-v2.mjs`; `ttsText()` there
applies the pronunciation fixes (Reh-ten-sha, Pilot Ops A.I., "if, and, or", roll-up) only to the spoken text.
Slides: `scripts/demo-slides.mjs`. Working files: `.demo-build-v2/`. The v1 script and video are untouched.
