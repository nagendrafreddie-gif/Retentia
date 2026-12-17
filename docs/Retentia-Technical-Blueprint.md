<!-- kicker: Retentia · Engineering Documentation -->
<!-- footer: Retentia Technical Blueprint -->
<!-- description: Retentia technical blueprint: architecture, technology stack, database schema, source code and change log -->

# Retentia Technical Blueprint

> **Audience:** engineers, technical reviewers and anyone who will run, extend or audit Retentia
> **Covers:** Retentia 0.1.0 at git commit `4b66c41` (17 December 2026) · Edition 1.1 · 17 December 2026 (1.1 adds the alert workflow, score-drop alerts, recommended actions and metric categories: sections 2.2, 2.5, 3.1, 3.2, 4.2–4.4, Part 5 and 6.2)
> **Companion documents:** *Retentia Platform Administration & Tenant Onboarding Manual* (operations), *Retentia User Guide & Role-Based Playbook* (customers), *Retentia Source Code Listing* (every source file in full)
> **Rule for this document:** no passwords, keys or other secrets appear in it. Demo names and `.demo` e-mail addresses are fictional.

## About this blueprint

Retentia is a multi-tenant Customer Success **health-score and early-warning** application. Client companies (tenants) load their customer accounts from spreadsheets, define the signals they track (metrics) and the rules that turn those signals into a 0–100 health score with Green / Amber / Red status, and each person sees only the accounts their position in the organization allows. A Platform Super Admin onboards and manages the client companies.

This blueprint explains how the product is built:

| Part | Content |
|---|---|
| 1 | Technology stack |
| 2 | Architecture: runtime, request and sign-in flow, multi-tenancy, scoring, import, retention, security controls |
| 3 | Database schema: every table, column, key, index and migration |
| 4 | Source code structure: folders, modules, server actions, key code |
| 5 | Build, run, test and operate |
| 6 | Change log from the git history |
| 7 | Known limitations and open items |

Every fact here was read from the code in the repository (`app/`, `components/`, `lib/`, `scripts/`, `tests/`) and the git log, not from memory.

---

## Part 1: Technology stack

| Layer | Technology | Version (package.json) | Why it is used |
|---|---|---|---|
| Runtime | Node.js | ≥ 20.9 (developed on 26.15) | Runs the Next.js server and the maintenance scripts |
| Web framework | Next.js, App Router | 16.5 | Server-rendered pages, Server Actions for every write, route handlers for downloads; `proxy.ts` (the renamed middleware) as request gate; `instrumentation.ts` for the retention schedule |
| UI | React | 19.3 | Server components for pages; a few client components (forms, importer, filter bar, charts, avatar picker) |
| Styling | Tailwind CSS (PostCSS plugin) | 4.3 | Utility classes plus a few component classes in `app/globals.css` |
| Language | TypeScript | 5.9 | Whole app; scripts and tests are plain ES modules (`.mjs`) |
| Database | SQLite through `better-sqlite3` | 12.11 | One embedded file, synchronous in-process queries, WAL mode, foreign keys, online backup API |
| Password hashing | `bcryptjs` | 3.0 | bcrypt, cost 10 |
| Spreadsheets | SheetJS (`@e965/xlsx`) | 0.20 | Parses `.xlsx/.xls/.csv` in the browser for import; writes `.xlsx` exports and the import template on the server |
| Server-only guard | `server-only` | 0.0.1 | Stops `lib/` modules that touch the database from being bundled into the browser |
| Two-factor codes | Node `crypto` (own RFC 6238 code in `lib/totp.ts`) | built in | Super Admin authenticator-app sign-in, no extra dependency |
| Charts | Own SVG components (`components/charts.tsx`) | — | Dashboard charts without a chart library |
| Dev / docs tooling | Playwright 1.65, ffmpeg-static, msedge-tts; `marked` + `docx` in `docs/tools` | dev only | Test pack browser checks, screenshots, walkthrough videos, building these PDF/DOCX documents |

**No external services.** There is no cloud database, e-mail, message queue, cache or third-party API. Everything runs in one Node.js process with one SQLite file, which keeps deployment and data protection simple. The consequences of that choice (one server, synchronous database) are discussed in Part 2.8 and Part 7.

---

## Part 2: Architecture

### 2.1 Runtime view

![Retentia runtime architecture](screenshots/blueprint/architecture.png)

| Component | Files | Responsibility |
|---|---|---|
| Request gate | `proxy.ts`, `lib/session-config.ts` | Requests without a session cookie go to `/login` (or `/session-expired` when the browser had signed in); every page request slides the cookie's 10-minute `maxAge` |
| Security headers | `next.config.ts` | CSP, HSTS, X-Frame-Options, Referrer-Policy, nosniff, Permissions-Policy, COOP on every response; `X-Powered-By` removed; 20 MB Server Action body limit for imports |
| Pages | `app/**/page.tsx` | Server components; each calls a `require*()` guard first |
| Server Actions | `app/actions/*.ts` | All writes (46 actions); each re-validates identity, permission, tenant ownership of every id and input limits |
| Route handlers | `app/api/*`, `app/uploads/avatars/[file]`, `app/session-expired/route.ts` | Excel/CSV downloads, profile photos, session clean-up |
| Domain library | `lib/*.ts` | Auth, scoping, scoring, import parsing, dates, retention, audit |
| Background work | `instrumentation.ts`, `lib/renewal-sync.ts`, `lib/scoring.ts` | Hourly retention check; daily renewal countdown (on each company's first request of the India day); background rescoring of large companies |
| Storage | `data/retentia.db`, `data/uploads/`, `data/backups/`, `data/archives/` | Everything beside the database file (`RETENTIA_DB_PATH`) |
| Maintenance | `scripts/*.mjs` | Database init, demo seed, backup, restore test, restore, Super Admin recovery |

### 2.2 Routes

| Route | Who | Purpose |
|---|---|---|
| `/login` | anyone | Sign-in; expiry banner with `?reason=session_expired` |
| `/set-password` | user in sign-in stage `password` | Choose own password after a one-time password |
| `/mfa` | Super Admin in stage `mfa` | Authenticator set-up or code |
| `/session-expired` | anyone | Deletes the session row and both cookies, 303 to `/login?reason=session_expired` |
| `/` | signed in | Super Admin → `/platform`, others → `/w` |
| `/platform`, `/platform/tenants/[id]`, `/platform/audit`, `/platform/settings` | Super Admin | Companies, company detail, Platform Audit Log, Platform Settings |
| `/w`, `/w/dashboard`, `/w/accounts`, `/w/accounts/[id]`, `/w/alerts`, `/w/digest`, `/w/profile` | company users, inspecting Super Admin | Overview, Dashboard, Accounts, account detail, Alerts (query: `status`, `severity`, `owner`, `bu`, `category`, `kind`, `account`), Digest & Action Report, My profile |
| `/w/admin/import`, `/users`, `/users/[id]`, `/org`, `/metrics`, `/rules`, `/settings`, `/audit` | Company Admins, inspecting Super Admin | Administration pages |
| `/api/accounts/export`, `/api/digest/export`, `/api/template` | signed-in company context | `.xlsx` / `.csv` downloads (401 without a session) |
| `/uploads/avatars/[file]` | users of the same company | Profile photos with `nosniff` |

### 2.3 Sign-in and request flow

![Sign-in stages and the per-request check](screenshots/blueprint/sign-in-request-flow.png)

**Staged sign-in.** `loginAction` never creates a fully signed-in session for a user who still owes a step. The session row's `stage` column says what is missing: `password` (the user must choose their own password, `must_change_password = 1`) or `mfa` (the Super Admin must enter an authenticator code). `getCtx()` treats any staged session as signed out, so only `/set-password` and `/mfa` (through `getPendingSession(stage)`) can use it. `requireCtx()` sends a staged user to the page for their step.

**The per-request check** (`lib/auth.ts`):

```ts
export async function getCtx(): Promise<Ctx | null> {
  const live = await liveSession();
  if (!live || live.s.stage) return null; // half-way through sign-in: no access to anything yet
  const { s, user, lastActivity, expiresAt } = live;
  const isSuper = !!user.is_super_admin;
  let tenant: Tenant | null = null;
  let impersonating = false;
  if (isSuper && s.impersonate_tenant_id) {
    tenant = db().prepare("SELECT * FROM tenants WHERE id = ?").get(s.impersonate_tenant_id) as Tenant | null;
    impersonating = !!tenant;
  } else if (user.tenant_id) {
    tenant = db().prepare("SELECT * FROM tenants WHERE id = ?").get(user.tenant_id) as Tenant | null;
    if (!tenant || tenant.status !== "active") return null; // suspended tenants are locked out
  }
  if (tenant) ensureDailyRenewalCountdown(tenant.id); // first request of the India day counts renewals down
  return { user, token: s.token, isSuper, tenant, impersonating,
    isAdmin: impersonating || (!isSuper && !!user.is_company_admin), lastActivity, expiresAt };
}
```

`liveSession()` rejects a session whose `expires_at` passed or whose `last_activity` is more than 600 seconds old (and deletes it, which also ends any impersonation), rejects disabled users, and slides both timestamps. Guards built on it: `requireCtx()`, `requireSuper()` (others go to `/w`), `requireTenant()`, `requireTenantAdmin()`.

**Sign-in protection** (`lib/login-guard.ts`): counters keyed `email:<address>` and `ip:<address>` in `login_attempts`; 5 e-mail failures or 20 IP failures lock for 15 minutes; unknown e-mails get a dummy bcrypt comparison so timing does not reveal accounts; every outcome is audited with IP and browser. The client IP is the last `X-Forwarded-For` entry. `lockedUntil(email)` and `lockTime()` drive the *Locked until* badges; `clearSignInLock(email)` is called by `unlockUserAction` (Company Admin), `platformUnlockUserAction` (Super Admin) and by both password-reset actions, each audited as `user.unlock`.

**Super Admin TOTP** (`lib/totp.ts`): 160-bit random base32 secret, SHA-1, 30-second steps, 6 digits, ±1 step for clock drift. The last used step is stored (`mfa_last_step`) and older or equal steps are refused, so a code cannot be replayed.

### 2.4 Multi-tenancy and visibility

Every customer table has `tenant_id`, and every query that reads customer data includes it. Ids that arrive from forms (role, unit, manager, owner, account) are re-checked against the acting tenant before use. The Super Admin has `tenant_id = NULL` and reaches a company only by **inspection** (`sessions.impersonate_tenant_id`), which gives Company Admin powers and marks every audit row `via_impersonation = 1`.

Who sees which accounts is one SQL fragment, `accountScope()` in `lib/scope.ts`:

```ts
export function accountScope(ctx: TenantCtx, alias = "a") {
  const t = ctx.tenant.id;
  if (ctx.isAdmin) return { where: `${alias}.tenant_id = ?`, params: [t] };
  const u = ctx.user.id;
  return {
    where: `${alias}.tenant_id = ? AND (
      ${alias}.owner_id IN (                       -- own book + whole reporting subtree
        WITH RECURSIVE sub(id) AS (
          SELECT ? UNION SELECT x.id FROM users x JOIN sub ON x.reports_to = sub.id WHERE x.tenant_id = ?
        ) SELECT id FROM sub)
      OR ${alias}.bu_id IN (                       -- granted units and all their sub-units
        WITH RECURSIVE gb(id) AS (
          SELECT bu_id FROM user_bu_grants WHERE user_id = ? AND tenant_id = ?
          UNION SELECT b.id FROM business_units b JOIN gb ON b.parent_bu_id = gb.id WHERE b.tenant_id = ?
        ) SELECT id FROM gb)
      OR ${alias}.id IN (SELECT account_id FROM user_account_grants WHERE user_id = ? AND tenant_id = ?)
      OR ${alias}.parent_account_id IN (           -- every Child of a Parent owned in the subtree
        SELECT p.id FROM accounts p WHERE p.tenant_id = ? AND p.owner_id IN (
          WITH RECURSIVE sub2(id) AS (
            SELECT ? UNION SELECT x.id FROM users x JOIN sub2 ON x.reports_to = sub2.id WHERE x.tenant_id = ?
          ) SELECT id FROM sub2))
    )`,
    params: [t, u, t, u, t, t, u, t, t, u, t],
  };
}
```

Each recursive step is bound to the same `tenant_id`, so neither a reporting line nor a unit hierarchy can reach another company. `canManageAccounts()` (Company Admins and anyone with direct reports) and `assignableOwners()` (admins: everyone active; leaders: their subtree) govern writes.

**Two hierarchies, kept apart:** *internal business units* (`business_units.parent_bu_id`, unlimited depth, the client's own teams) and *customer Parent / Child accounts* (`accounts.parent_account_id`, two levels, the client's customer's entities). `lib/hierarchy.ts` enforces same-tenant, no self-parent, no cycles, two levels, and computes family roll-ups (ARR-weighted health).

### 2.5 Scoring engine

A rule is a points value, an optional flag and a condition tree (`rules.condition_json`, AND/OR groups over metric comparisons, evaluated by `evalNode` in `lib/metric-utils.ts`). `computeExplain()` in `lib/scoring.ts`:

```ts
const base = c.tenant.base_score;
const rawScore = base + fired.reduce((s, f) => s + f.points, 0);
const score = Math.max(0, Math.min(Math.max(100, base), rawScore));
const thresholdStatus: Status = score >= c.tenant.green_min ? "green" : score >= c.tenant.yellow_min ? "yellow" : "red";
return { base, fired, rawScore, score, thresholdStatus, flagStatus, status: worst(thresholdStatus, flagStatus), ... };
```

A flag can only make a status worse. The result is stored on the account (`score`, `status`, `explain_json` for the "Health score explained" panel) and a `score_history` row is added only when score or status changes. The database keeps `yellow`; `lib/status.ts` shows it as **Amber**.

**Time-sliced heavy work (H2).** SQLite calls are synchronous, so one long loop would block every company. `inSlices()` processes items for about 12 ms per transaction, then yields 4 ms. `rescoreTenant()` waits for companies under 2,000 accounts and runs bigger ones in the background; a newer full rescore of the same company makes older ones stop (generation counter).

```ts
export async function inSlices<T>(items: T[], fn: (item: T, index: number) => void, stop?: () => boolean) {
  let i = 0;
  while (i < items.length) {
    if (stop?.()) return false;
    const start = performance.now();
    db().transaction(() => {
      do { fn(items[i], i); i++; } while (i < items.length && performance.now() - start < SLICE_MS);
    })();
    if (i < items.length) await yieldToOthers();
  }
  return true;
}
```

**Days to Renewal** (`lib/renewal-sync.ts`): a number metric named like "Days to Renewal" is kept equal to the days from today (India calendar day) to `accounts.renewal_date`, on account save, inline metric update and import, and once per company per India day on its first request; changed accounts are rescored in the background. **One source per account:** `renewalDrivenDate(tenantId, accountId, metricId)` returns the Renewal Date when the metric is the countdown metric and the account has one; `saveAccountAction` and the importer then skip a typed value, and `updateMetricInlineAction` refuses it with "Days to Renewal is counted from the account's Renewal Date…". The account form shows a read-only *⟳ from Renewal Date* box (not submitted), and the account page shows an *auto* badge instead of the edit button. Without a Renewal Date the number is typed as before (`lib/renewal.ts`: `isDaysToRenewal`, `renewalCountdownText`).

**Recommended actions and categories (17 Dec).** Each rule may carry `recommendation` text (≤ 500 characters, same formula-injection guard as names). `computeExplain` copies it and the rule's category onto every `FiredRule`; a rule's category is the most frequent `metrics.category` among its condition leaves (first leaf wins a tie, no leaves → `other`; `ruleCategory()` in `lib/categories.ts`). Explanations stored before the change have neither, so pages fall back to `ruleCategories(tenantId)` and the rule's current text.

**Score-drop rules and alerts (17 Dec).** `loadCtx` splits active rules: `kind = 'score_drop'` rules (with `drop_points` X > 0 and `lookback_days` N > 0) go to `dropRules` and are not evaluated as conditions. `persist()` runs in one transaction:

1. `computeExplain` (metric rules only, so score-drop rules never add points);
2. `scoreDrops()`: peak = max(the latest `score_history` score at or before now − N days, every score after it); drop = peak − new score (rounded to 0.1); fires when drop ≥ X. Fired drops are added to `explain.trend` and their flags can only worsen `flagStatus` / `status`;
3. `writeScore` (account row + history when changed);
4. `syncAlerts(tenantId, accountId, triggers, firedRuleIds)` in `lib/alerts.ts`: triggers are fired rules with `raise_alert = 1` (severity = flag, or `info`) plus fired score drops. It opens an alert when the rule has no active one and no running suppression; reopens a suppressed alert whose `suppressed_until` has passed if the rule still fires; and auto-resolves open, acknowledged or suppressed alerts whose rule no longer fires (resolution type *Cleared automatically*, `auto_closed = 1`, with the reason: rule deleted / deactivated, alerts turned off, drop recovered, or rule no longer fires). Each step writes a company audit row with actor `system`.

A partial unique index allows only one active alert per account and rule. Because alerts depend on the date (look-back windows, suppression end dates), `ensureFreshScores(tenantId)` (called from `getCtx`) rescores a company once per India day and whenever `SCORING_VERSION` changes (key `rescore:<tenantId>` in `app_meta`); it waits only after a version change. People change alerts through `app/actions/alerts.ts` (acknowledge from open; resolve from open/acknowledged/suppressed with a type and notes; suppress from open/acknowledged with a reason, notes and an optional date up to 365 days ahead; reopen from resolved/suppressed unless another alert is active). Every action re-checks the tenant and `canSeeAccount`, and audits.

### 2.6 Import pipeline

1. **Browser** (`components/importer.tsx`): SheetJS reads the file locally; columns are auto-mapped (Account Name, Owner, Business Unit, Renewal Date, Parent Account Name, Child Segment Label, metrics); owner and unit values are mapped to ids; duplicate account names (case and space insensitive) must be resolved row by row; ambiguous dates require a day-first / month-first choice. Only the mapped rows (with their spreadsheet row numbers) are sent.
2. **Server** (`importAccountsAction` in `app/actions/import.ts`): Company Admin only; ≤ 50,000 rows; one import per company at a time; duplicates that still arrive are all skipped. Pass 1, in time slices: per row, length limits, formula guard, owner/unit belong to the tenant, date parsing, **every metric value validated before anything is written**, then create or update the account (matched by name, case-insensitive) and its metric values with a per-row change log. Pass 2 links Parent / Child (so parents can appear later in the file). Then Days to Renewal is synced, touched accounts are rescored, and `account.import` / `import.complete` audit rows are written.

### 2.7 Company lifecycle and data retention

- **Plan tiers** (`lib/plans.ts`): Starter 1–9, Growth 10–99, Enterprise 100–100,000 seats; downgrades below the seats in use are allowed and only block new or re-enabled users.
- **Retention** (`lib/retention.ts`): `tenants.retention_days` (NULL = keep) and `tenants.suspended_at`. `instrumentation.ts` runs `runRetention()` every hour (`RETENTIA_RETENTION_SCHEDULE=off` disables it).
- **Backup before every deletion**: `backupBeforeDeletion()` runs `scripts/backup.mjs` into `data/archives/<label>-<time>/`; if it fails, nothing is deleted.

```ts
export function purgeTenant(tenantId, actor, reason) {
  // 1. what is about to be deleted: row counts, users, account names
  // 2. verified backup first; no backup, no deletion
  const b = backupBeforeDeletion(slugOf(t.name));
  if (!b.ok) return b;
  fs.writeFileSync(path.join(archive, "deleted-data.json"), JSON.stringify({ company, deleted_at, deleted_by, reason, backup, rows_deleted, users, accounts }));
  // 3. delete (foreign keys cascade from tenants to every tenant table and from users to sessions)
  d.transaction(() => { /* sessions, impersonation, DELETE FROM tenants, one surviving platform audit row */ })();
  // 4. the deleted users' uploaded photos
  removeUserUploads(users.map((u) => u.id));
}
```

- **Delete user** (`deleteUserAction`): only after accounts and direct reports are transferred, with a reason, a typed e-mail confirmation, not self, not the last active Company Admin; backup first; the e-mail is scrubbed from the audit trail (replaced by "deleted user (Name)").

### 2.8 Security controls summary

| Area | Control | Where |
|---|---|---|
| Passwords | bcrypt cost 10; policy (8+, upper, digit, special) in browser and server; one-time handed-over passwords; published passwords refused | `lib/password-policy.ts`, `lib/auth.ts`, `app/actions/auth.ts` |
| Brute force | 5 per e-mail / 20 per IP, 15-minute lock, persistent counters, timing-safe unknown e-mails | `lib/login-guard.ts` |
| Super Admin | TOTP second factor, replay protection, server-only recovery tool | `lib/totp.ts`, `app/mfa`, `scripts/recover-superadmin.mjs` |
| Sessions | 32-byte random tokens, httpOnly, SameSite=Lax, Secure in production, 10-minute sliding idle timeout enforced server-side | `lib/auth.ts`, `proxy.ts` |
| Tenant isolation | `tenant_id` on every query; ids re-checked; recursive CTEs bound to tenant | `lib/scope.ts`, `app/actions/*` |
| Authorization | Every page and action calls a guard; actions re-check role and scope | `require*()`, `canManageAccounts`, `canSeeAccount` |
| Browser | CSP, frame-ancestors none, HSTS, nosniff, Permissions-Policy, COOP | `next.config.ts` |
| Input | Length limits, number ranges and strict parsing, calendar-date parsing, formula-injection guard, upload type sniffing (JPG/PNG/WebP ≤ 2 MB) | `lib/text-input.ts`, `lib/metric-utils.ts`, `lib/dates.ts`, `app/actions/profile.ts` |
| Audit | Append-only `audit_log` with platform / company scope and impersonation flag; sign-ins, recoveries and deletions included | `lib/audit.ts` |
| Availability | Time-sliced heavy work; background rescoring; one import per company | `lib/scoring.ts` |
| Recovery | Online, verified, rotated backups with off-site copy; restore test; restore with safety copy | `scripts/backup.mjs`, `restore-test.mjs`, `restore.mjs` |

---

## Part 3: Database schema

![Entity relationships](screenshots/blueprint/database-er.png)

The schema lives in `lib/schema.sql` (fresh installs) and is upgraded by additive migrations in `lib/db.ts` (existing databases). The database opens in WAL mode with `PRAGMA foreign_keys = ON`. 17 tables.

### 3.1 Tables and columns

**platform_settings** (single row, `id = 1`)

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | `CHECK (id = 1)` |
| `brand_name` | TEXT NOT NULL | default `Retentia` |
| `brand_domain` | TEXT NOT NULL | default `platform.io` |

**tenants** (client companies)

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `name` | TEXT NOT NULL | |
| `slug` | TEXT NOT NULL UNIQUE | generated from the name, `-2`, `-3` on collision |
| `status` | TEXT | `active` / `suspended` |
| `plan_tier` | TEXT | Starter / Growth / Enterprise |
| `seat_limit` | INTEGER | default 10; must fit the tier's range |
| `report_schedule` | TEXT | `daily` / `weekly` / `monthly` (Digest look-back) |
| `base_score`, `green_min`, `yellow_min` | INTEGER | 100, 70, 40 by default |
| `renewal_window_days`, `stale_days` | INTEGER | 90, 30 |
| `created_at` | TEXT | `datetime('now')`, UTC |
| `retention_days` | INTEGER NULL | days suspended before deletion; NULL = keep |
| `suspended_at` | TEXT NULL | set on suspension, cleared on activation |

**users**

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | |
| `tenant_id` | INTEGER → tenants, CASCADE | NULL for the Super Admin |
| `email` | TEXT NOT NULL UNIQUE COLLATE NOCASE | unique across the platform |
| `name`, `password_hash` | TEXT NOT NULL | bcrypt |
| `is_super_admin`, `is_company_admin` | INTEGER 0/1 | |
| `role_id` → roles, `bu_id` → business_units, `reports_to` → users | INTEGER, SET NULL | reporting hierarchy, unlimited depth |
| `status` | TEXT | `active` / `disabled` |
| `designation`, `joining_date`, `date_of_birth`, `gender`, `country`, `avatar_url` | TEXT | profile (14 Dec migration) |
| `must_change_password` | INTEGER default 0 | 1 = must choose own password at next sign-in |
| `mfa_secret`, `mfa_enabled`, `mfa_last_step` | TEXT, INTEGER, INTEGER | Super Admin TOTP |

Indexes: `idx_users_tenant (tenant_id)`, `idx_users_reports_to (reports_to)`.

**sessions**

| Column | Type | Notes |
|---|---|---|
| `token` | TEXT PK | 32 random bytes, hex |
| `user_id` | INTEGER → users, CASCADE | |
| `impersonate_tenant_id` | INTEGER → tenants, SET NULL | Super Admin inspection |
| `expires_at`, `last_activity` | TEXT | 10-minute sliding window |
| `stage` | TEXT NULL | NULL / `password` / `mfa` |

**login_attempts**: `key` TEXT PK (`email:…` / `ip:…`), `fails` INTEGER, `window_start` TEXT, `locked_until` TEXT.

**app_meta**: `key` TEXT PK, `value` TEXT. Records one-off steps (`published_password_rotation_v2`, `superadmin_mfa_v1`, `metric_categories_v1`), the daily countdown marker per company (`renewal_countdown:<id>`) and the daily rescore marker (`rescore:<id>` = `<SCORING_VERSION>|<India date>`).

**roles**: `id`, `tenant_id` → tenants CASCADE, `name`; `UNIQUE (tenant_id, name)`.

**business_units**: `id`, `tenant_id` → tenants CASCADE, `name`, `parent_bu_id` → business_units SET NULL, `country`, `industry_sector`; `UNIQUE (tenant_id, name)`; index `idx_bu_parent`.

**accounts**

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | |
| `tenant_id` | → tenants CASCADE | |
| `name` | TEXT NOT NULL | `UNIQUE (tenant_id, name)`; import match key (case-insensitive) |
| `owner_id` → users, `bu_id` → business_units | SET NULL | |
| `renewal_date` | TEXT | `YYYY-MM-DD` calendar date |
| `score` REAL, `status` (`green`/`yellow`/`red`), `explain_json`, `scored_at` | | last scoring result |
| `created_at`, `updated_at` | TEXT | |
| `parent_account_id` | → accounts SET NULL | customer Parent / Child |
| `child_dimension_type`, `child_segment_label` | TEXT | how children are sliced / a child's slice |

Indexes: `idx_accounts_tenant`, `idx_accounts_owner`, `idx_accounts_parent (tenant_id, parent_account_id)`.

**user_bu_grants** (`user_id`, `bu_id` PK; `tenant_id`) and **user_account_grants** (`user_id`, `account_id` PK; `tenant_id`): extra visibility, all CASCADE.

**metrics**: `id`, `tenant_id`, `name` (unique per tenant), `kind` (`quantitative`/`qualitative`), `format` (`percent`/`number`/`currency`/`picklist`/`boolean`), `options_json`, `direction` (`higher`/`lower`), `editable_by` (`admin`/`csm`), `description`, `sort_order`, `category` (`adoption`/`operational`/`engagement`/`sentiment`/`commercial`/`other`, default `other`, CHECK).

**metric_values**: PK (`account_id`, `metric_id`), `tenant_id`, `value_num` REAL, `value_text` TEXT, `source` (`manual`/`import`/`renewal_date`), `updated_by` → users SET NULL, `updated_at`; index `idx_mv_tenant`.

**rules**: `id`, `tenant_id`, `name`, `condition_json`, `points`, `flag` (`none`/`yellow`/`red`), `active`, `sort_order`, `created_at`, `recommendation` (TEXT, default ''), `raise_alert` (0/1), `kind` (`metric`/`score_drop`, CHECK), `drop_points`, `lookback_days` (INTEGER NULL; score-drop rules only, stored with an empty condition and 0 points).

**alerts**

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | |
| `tenant_id` → tenants, `account_id` → accounts | CASCADE | |
| `rule_id` → rules | SET NULL | `rule_name` keeps the name |
| `kind` | TEXT | `rule` / `score_drop` |
| `severity` | TEXT | `red` / `yellow` / `info` (yellow shown as Amber) |
| `status` | TEXT | `open` / `acknowledged` / `resolved` / `suppressed` |
| `trigger_summary`, `recommendation`, `category` | TEXT | copied when the alert opens |
| `opened_at`, `acknowledged_at`/`_by`, `resolved_at`/`_by`, `suppressed_at`/`_by`, `updated_at` | TEXT / → users SET NULL | who and when |
| `resolution_type`, `resolution_notes` | TEXT | type from a fixed list, notes ≤ 2,000 |
| `suppression_reason`, `suppression_notes`, `suppressed_until` | TEXT | until = calendar date or NULL (until the rule stops firing) |
| `auto_closed` | INTEGER 0/1 | 1 = resolved by Retentia |

Indexes: `idx_alerts_tenant_status (tenant_id, status)`, `idx_alerts_account (account_id)`, and the partial unique index `idx_alerts_one_active ON alerts(account_id, rule_id) WHERE status IN ('open','acknowledged')`.

**score_history**: `id`, `tenant_id`, `account_id` → accounts CASCADE, `score`, `status`, `recorded_at`; index `idx_sh_account (account_id, recorded_at)`.

**audit_log**: `id`, `scope` (`platform`/`company`), `tenant_id` → tenants CASCADE, `account_id` → accounts SET NULL, `actor_id`, `actor_email`, `via_impersonation`, `action`, `details`, `created_at`; indexes `idx_audit_tenant (tenant_id, created_at)`, `idx_audit_account`.

### 3.2 Migrations (lib/db.ts)

Migrations are additive and idempotent; `MIGRATION_VERSION = 11` makes a hot-reloaded dev server re-run them on its cached handle.

| Step | Change | Introduced |
|---|---|---|
| 1 | `sessions.last_activity`; old sessions dropped | 12 Dec 2026 (10-minute timeout) |
| 2 | Six `users` profile columns | 14 Dec (GTM release) |
| 3 | `business_units.parent_bu_id`, `country`, `industry_sector`; `idx_bu_parent` | 14 Dec |
| 4 | `accounts.parent_account_id`, `child_dimension_type`, `child_segment_label`; `idx_accounts_parent` | 14 Dec (hierarchy) |
| 5 | `users.must_change_password`, `sessions.stage`, `app_meta`, `login_attempts`; one-off rotation of published passwords | 16 Dec (C1, C2) |
| 6 | `tenants.retention_days`, `suspended_at`; already-suspended companies start counting now | 16 Dec (OBS-0009) |
| 7 | `users.mfa_secret`, `mfa_enabled`, `mfa_last_step`; existing Super Admin sessions closed once | 16 Dec (MFA) |
| 8 | `rules.recommendation` | 17 Dec (recommended actions) |
| 9 | `metrics.category` with CHECK; once (`metric_categories_v1`) categories for metrics named exactly like the starter metrics | 17 Dec (categories) |
| 10 | `rules.raise_alert`, set to 1 where `flag != 'none'` in the same transaction; `alerts` table and its three indexes | 17 Dec (alert workflow) |
| 11 | `rules.kind`, `drop_points`, `lookback_days` | 17 Dec (score-drop alerts) |

Phase 13 of the test pack builds a database from the schema at commit `185ceb6` (before steps 8–11), fills it, starts the new build on it and checks that nothing is lost and every step ran.

### 3.3 Data outside the database

| Path | Content | Backed up |
|---|---|---|
| `data/uploads/avatars/` | uploaded profile photos (`u<id>-<random>.<ext>`) | yes, by `scripts/backup.mjs` |
| `public/avatars/` | six preset avatars (part of the code) | in git |
| `data/backups/backup-<IST time>/` | database copy, uploads, `manifest.json`, plus `backup.log` | — |
| `data/archives/<name>-<time>/` | backup and `deleted-data.json` taken before a company or user deletion | — |
| `data/one-time-passwords-*.txt` | written once by the published-password rotation; to be deleted after hand-over | never (git-ignored) |

---

## Part 4: Source code structure

About 7,800 lines of application code (TypeScript/TSX/SQL) plus scripts and a security test pack. The full text of every file is in the *Retentia Source Code Listing*.

### 4.1 Folder map

```text
retentia/
├─ proxy.ts                 request gate (Next.js 16 "middleware")
├─ instrumentation.ts       hourly data-retention schedule
├─ next.config.ts           security headers, server-external better-sqlite3
├─ app/
│  ├─ layout.tsx, globals.css, icon.svg, page.tsx (home redirect)
│  ├─ login/  set-password/  mfa/  session-expired/
│  ├─ platform/             Super Admin console: companies, tenants/[id], audit, settings
│  ├─ w/                    company workspace: overview, dashboard, accounts, digest, profile
│  │  └─ admin/             import, users, org, metrics, rules, settings, audit
│  ├─ actions/              Server Actions: auth, platform, org, accounts, import, config, profile
│  ├─ api/                  accounts/export, digest/export, template
│  └─ uploads/avatars/[file] photo route
├─ components/              UI building blocks (forms, importer, filter bar, bulk reassign, charts …)
├─ lib/                     domain logic and data access (server-only)
├─ public/                  logo, preset avatars
├─ scripts/                 init-db, seed-demo, backup, restore-test, restore, recover-superadmin, e2e-hierarchy, demo videos
├─ tests/security/          7-phase security, accuracy and scale test pack
└─ docs/                    manuals, guides, screenshots, build tools, videos, observation tracker
```

### 4.2 Library modules (lib/)

| File | Lines | Purpose |
|---|---|---|
| `db.ts` | 199 | Opens the database (WAL, FKs), applies schema and migrations, seeds the Super Admin with a one-time password, rotates published passwords, `tx()` helper |
| `schema.sql` | 245 | Full schema for fresh installs |
| `auth.ts` | 200 | Sessions, staged sign-in, `getCtx()`, guards, impersonation, bcrypt helpers, temporary passwords |
| `session-config.ts` | 36 | Cookie names, 600-second TTL, cookie options |
| `login-guard.ts` | 90 | Lockout counters, client IP, sign-in audit |
| `totp.ts` | 57 | RFC 6238 secret, codes, verification with replay protection, `otpauth://` URI |
| `password-policy.ts` | 20 | The four rules and the single error message (shared with the browser) |
| `scope.ts` | 73 | `accountScope()`, `canSeeAccount()`, subtree, `canManageAccounts()`, `assignableOwners()` |
| `bu.ts` | 68 | Business-unit tree, labels, descendant expansion, loop checks |
| `hierarchy.ts`, `hierarchy-shared.ts` | 92, 23 | Parent / Child validation, family statistics, ARR metric, money formatting |
| `queries.ts` | 131 | Account list SQL (`ACCOUNT_SELECT`), filters, parent options and families |
| `accounts.ts` | 41 | Shared account helpers |
| `scoring.ts` | 217 | Rule evaluation, explain, score drops, persistence (score, history and alerts in one transaction), time-sliced, background and daily rescoring |
| `alerts.ts`, `alert-shared.ts` | 127, 46 | `syncAlerts`, `scopedAlerts`, `activeAlertCounts`; status / severity labels, resolution and suppression lists (shared with the browser) |
| `categories.ts` | 36 | Metric categories, labels, `ruleCategory()` |
| `metric-utils.ts` | 189 | Metric value parsing (ranges, Indian separators), formatting, condition evaluation and description |
| `status.ts` | 30 | Status names (yellow shown as Amber), query aliases |
| `digest.ts` | 106 | Digest & Action Report data (risks with recommended actions, score drops, open alerts, renewals, stale fields) |
| `renewal.ts`, `renewal-sync.ts` | 15, 52 | Days-until helper; Days to Renewal countdown |
| `dates.ts` | 97 | India calendar day, date parsing with day/month order, Excel serial dates |
| `text-input.ts` | 52 | Length limits, formula-injection guard, duplicate-name key |
| `xlsx-server.ts` | 36 | Server-side `.xlsx` / `.csv` writing with CSV formula escaping and Excel cell limit |
| `tenant-setup.ts` | 63 | Starter metrics (with categories), rules (with recommended actions and alerts) and the starter score-drop rule for a new company |
| `plans.ts` | 18 | Plan tiers and seat ranges |
| `retention.ts` | 126 | Deletion dates, backup before deletion, company purge, retention run, photo clean-up |
| `audit.ts` | 32 | Audit writer (scope, tenant, impersonation flag) |
| `avatars.ts`, `countries.ts`, `constants.ts`, `types.ts` | | Presets, ISO country list, plan and delete-reason lists, shared types |

### 4.3 Server Actions (app/actions/)

| File | Actions |
|---|---|
| `auth.ts` | `loginAction`, `setNewPasswordAction`, `verifyMfaAction`, `logoutAction`, `exitImpersonationAction`, `changeOwnPasswordAction` |
| `platform.ts` | `createTenantAction`, `updateTenantAction`, `setTenantStatusAction`, `createCompanyAdminAction`, `setCompanyAdminFlagAction`, `platformSetUserStatusAction`, `platformUpdateUserAction`, `platformResetPasswordAction`, `inspectTenantAction`, `updatePlatformSettingsAction`, `deleteTenantNowAction` |
| `org.ts` | `createLookupAction`, `renameLookupAction`, `deleteLookupAction` (roles), `createBuAction`, `updateBuAction`, `createUserAction`, `updateUserAction`, `setUserGrantsAction`, `setUserStatusAction`, `resetUserPasswordAction`, `offboardUserAction` (transfer), `deleteUserAction` |
| `accounts.ts` | `saveAccountAction`, `updateMetricInlineAction`, `deleteAccountAction`, `recalcAllAction`, `bulkReassignAccountsAction` |
| `import.ts` | `importAccountsAction` |
| `config.ts` | `createMetricAction`, `updateMetricAction`, `deleteMetricAction`, `moveMetricAction`, `saveRuleAction`, `deleteRuleAction`, `toggleRuleAction`, `updateCompanySettingsAction` |
| `profile.ts` | `choosePresetAvatarAction`, `removeAvatarAction`, `uploadAvatarAction`, `updateOwnProfileAction` |
| `alerts.ts` | `acknowledgeAlertAction`, `resolveAlertAction`, `suppressAlertAction`, `reopenAlertAction` |

Common pattern of a write:

```ts
export async function bulkReassignAccountsAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const ctx = await requireTenant();                                   // 1. who is acting
  if (!canManageAccounts(ctx)) return { error: "You don't have permission to reassign accounts." };
  const ids = [...new Set(fd.getAll("ids").map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (!ids.length) return { error: "Tick the accounts to reassign first." };   // 2. validate input
  const ownerId = Number(str(fd, "owner_id"));
  if (!assignableOwners(ctx).some((o) => o.id === ownerId)) return { error: "Choose a new owner from your team." };
  if (ids.some((id) => !canSeeAccount(ctx, id))) return { error: "Some of the selected accounts are outside your view." };
  tx(() => { /* 3. one transaction: move accounts (and children with the same owner) */ });
  for (const m of moved) audit(ctx, "company", "account.update", `Owner: … → … (bulk reassignment)`, { accountId: m.id }); // 4. audit
  revalidatePath("/w", "layout");                                      // 5. refresh pages
  return { ok: `Reassigned ${moved.length} account(s) to ${to}.` };
}
```

### 4.4 Components (components/)

| File | Purpose |
|---|---|
| `forms.tsx` | `ActionForm` (useActionState + messages + reset), `Submit`, `ConfirmSubmit` (click twice within 4 s), `PasswordInput` with live policy checklist |
| `filter-bar.tsx` | Filters that apply on change / after typing; Clear; state kept in the URL |
| `importer.tsx` | Client-side import: file read, mapping, value mapping, duplicate and date-order resolution, submit |
| `bulk-reassign.tsx` | Tick-box bar and select-all for bulk reassignment |
| `plan-seat-fields.tsx` | Plan tier + seat limit with tier ranges and the downsizing warning |
| `account-modal.tsx` | New / Edit account incl. Parent / Child and the Days-to-Renewal suggestion |
| `rule-builder.tsx`, `rule-row.tsx` | Rule type (metric / score drop), AND/OR condition builder, recommended action, raise-alert box; rule list rows |
| `alerts-table.tsx`, `alert-actions.tsx` | Alert table with severity and status pills; Acknowledge / Resolve / Suppress / Reopen buttons and forms |
| `metric-form.tsx`, `metric-input.tsx`, `metric-row.tsx`, `inline-metric.tsx` | Metric registry and value editors |
| `charts.tsx` | SVG donut, bars and lists for the Dashboard |
| `audit-table.tsx`, `ui.tsx`, `nav-link.tsx`, `print-button.tsx` | Tables, badges, page headers, dates in IST, navigation, print |
| `avatar.tsx`, `avatar-picker.tsx`, `country-select.tsx`, `BrandLogo.tsx` | Profile picture, picker, country list, logo |

### 4.5 Scripts (scripts/)

| Script | Purpose |
|---|---|
| `init-db.mjs` (`npm run db:init` / `db:reset`) | Create or reset the database |
| `seed-demo.mjs` (`npm run demo:seed`) | Recreate the demo tenants; requires `DEMO_PASSWORD` (no built-in demo password) |
| `backup.mjs` (`npm run db:backup`) | Online verified backup with uploads, manifest, rotation, optional off-site copy |
| `restore-test.mjs` (`npm run db:restore-test`) | Restore into a temp folder and verify |
| `restore.mjs` | Dry run, or `--yes` to restore after testing, keeping a pre-restore copy |
| `recover-superadmin.mjs`, `Recover-Super-Admin.cmd`, `recover-superadmin.ps1` | Unlock / new one-time password / new authenticator, from the server only |
| `reset-superadmin-mfa.mjs` | Older equivalent of `recover-superadmin authenticator` |
| `e2e-hierarchy.mjs` | 41-check Parent / Child end-to-end test on a database copy |
| `make-demo-video*.mjs`, `make-reel-9x16.mjs`, `demo-*.mjs`, `make-avatars.mjs` | Marketing and walkthrough media, avatars |

---

## Part 5: Build, run, test and operate

| Task | Command (PowerShell, in `retentia\`) |
|---|---|
| Install | `npm install` |
| Development server | `npm run dev` (port 3000) |
| Production build | `node node_modules/next/dist/bin/next build` (or `npm run build` where `next` is on PATH) |
| Production server | `npm start` behind HTTPS, or `next start -p <port>` |
| Type check | `npm run typecheck` |
| First Super Admin | Set `SUPERADMIN_PASSWORD`, or read the one-time password printed once at first start; password change and authenticator set-up follow |
| Backup / verify / restore | `npm run db:backup` · `npm run db:restore-test` · `node scripts/restore.mjs <folder> --yes` |
| Super Admin recovery | `scripts\Recover-Super-Admin.cmd` |
| Security test pack | `node tests/security/run-all.mjs` (phases 1–4 and 6–13) · `node tests/security/run-all.mjs scale` (phase 5) · after a build |
| Tester copy online | `start-retentia-tester.ps1` / `stop-retentia-tester.ps1` (port 3100 + Cloudflare quick tunnel; Admin Manual Section 6) |
| Documents | `node docs/tools/build-manual.mjs <file.md>` → PDF + DOCX |

**Environment variables:** `RETENTIA_DB_PATH`, `SUPERADMIN_PASSWORD`, `NODE_ENV`, `RETENTIA_HTTPS`, `RETENTIA_BACKUP_DIR`, `RETENTIA_BACKUP_KEEP`, `RETENTIA_BACKUP_COPY_TO`, `RETENTIA_RETENTION_SCHEDULE`, `RETENTIA_RETENTION_INTERVAL_MS`. Time zone for "today" is fixed in code (`APP_TIME_ZONE = "Asia/Kolkata"`).

**Test pack** (`tests/security`): every phase starts the production build on its own port against a throw-away database; the live database is never written.

| Phase | File | Checks |
|---|---|---|
| 1 | `phase1-isolation.mjs` | Cross-company isolation of pages, actions, exports and photos |
| 2 | `phase2-roles.mjs` | Role and scope rules (admin, leader, CSM, exception CSM) |
| 3 | `phase3-auth-input.mjs` | Sign-in, sessions, brute force, headers, input handling, secrets |
| 4 | `phase4-accuracy.mjs` | Scoring, import values, dates, duplicates |
| 5 | `phase5-scale.mjs` | 5,000-row imports, large companies, response times |
| 6 | `phase6-fixes.mjs` | Proof of each security fix (C1, C2, MFA, H1–H6, duplicates, numbers) |
| 7 | `phase7-observations.mjs` | Proof of each observation fix (OBS-0001, 0006, 0007, 0008, 0009, 0014, 0413) |
| 8 | `phase8-renewal-countdown.mjs` | Days to Renewal has one source: form, inline editor and import cannot type over the countdown; typing works without a Renewal Date. 14 checks |
| 9 | `phase9-recommendations.mjs` | Recommended action saved, limited, shown on the account page and in the Digest and its export; starter text. 12 checks |
| 10 | `phase10-categories.mjs` | Metric categories: form, validation, starter categories, rule category (most frequent, tie), drivers by category on the account page and Dashboard, unit filter and CSM visibility. 18 checks |
| 11 | `phase11-alerts.mjs` | Alert workflow: open, one active per rule, acknowledge / resolve / suppress / reopen rules, auto-resolve, suppression end, visibility and isolation, audit, badge, tile, Digest. 52 checks |
| 12 | `phase12-score-drop.mjs` | Score-drop rules: validation, peak-in-window maths, no points, flag, one alert while the drop lasts, auto-close on recovery, editing X and N, deactivation, independent re-calculation. 27 checks |
| 13 | `phase13-migration.mjs` | Upgrade of a database built from the schema before 17 Dec: columns, alerts table, categories, raise_alert only on flagged rules, no rule added or changed, rescore and alerts on first visit, idempotent reopen. 13 checks |
| – | `tests/repo-files-not-ignored.mjs` | No source file under app/, lib/, components/, scripts/ is hidden by `.gitignore` |

The pack was introduced with 604 checks (commit `9f2a1f2`) and grew with every fix.

**Source control.** Git repository `retentia\` (branch `main`, `core.autocrlf false`), private GitHub remote. `.gitignore` keeps the database, backups, archives, uploads, one-time password files and `.env` files out of git. Working rule: commit before a change, one finding per commit, each with a test.

---

## Part 6: Change log

### 6.1 Before version control (from the project's working notes)

| Date | Milestone |
|---|---|
| Dec 2026 (to 12 Dec) | Core product: multi-tenant workspace, Platform Console, metric registry, rule engine and scoring, Excel/CSV import, Digest & Action Report, RBAC by reporting line and grants, audit logs, impersonation |
| 12 Dec 2026 | 10-minute sliding idle timeout (`proxy.ts` + server-side `last_activity`), login hard-redirect, shared password policy; Platform Admin Manual and Customer User Guide first editions |
| 13 Dec 2026 | Brand logo (R + ECG pulse) across login, sidebars, icon and documents |
| 14 Dec 2026 | GTM release: Dashboard with Export to PDF, Yellow shown as Amber, nested internal business units with country and sector, user profile fields and photos; customer Parent / Child account hierarchies with family roll-ups; walkthrough video modules |
| 15 Dec 2026 | More walkthrough videos and a vertical CXO pitch; profile-form select fix |

### 6.2 Git history (16–17 December 2026)

| # | Commit | Change |
|---|---|---|
| 1 | `08ec8e2` | **Baseline**: Retentia as of 16 Dec 2026 before the security fixes |
| 2 | `9f2a1f2` | Security test pack (604 checks) under `tests/security` |
| 3 | `4209354` | **C1** No published or built-in passwords: Super Admin from `SUPERADMIN_PASSWORD` or a one-time password; every new, admin-created or reset password must be replaced at first sign-in (`/set-password`); published passwords refused forever; accounts on them rotated to one-time passwords in a private file; docs, seeds and video scripts no longer contain passwords (`DEMO_PASSWORD` required). 23 checks |
| 4 | `a3504b3` | Removed a stray copy of a test file |
| 5 | `f8c33c1` | **C2** Sign-in rate limiting: 5 per e-mail and 20 per IP lock for 15 minutes, persisted in `login_attempts`; dummy bcrypt for unknown e-mails; full sign-in audit with IP and browser. 19 checks |
| 6 | `5628a8f` | **MFA** Super Admin authenticator-app sign-in (RFC 6238), one-time key display, no code reuse, 5 wrong codes lock, `scripts/reset-superadmin-mfa.mjs`. 14 checks |
| 7 | `92c4f6f` | **H6** Browser security headers (CSP, X-Frame-Options, HSTS, Referrer-Policy, nosniff, Permissions-Policy, COOP); `X-Powered-By` removed; `RETENTIA_HTTPS`. 10 checks |
| 8 | `7ed35e3` | **H3** Spreadsheet formula injection: names starting with `= + - @` or tab refused; CSV cells escaped. 5 checks |
| 9 | `b5c889e` | **H4** Length limits on every text input; import refuses over-long values; Excel cells capped at 32,767 characters. 7 checks |
| 10 | `857ca29` | **H5** Calendar dates in India time (`lib/dates.ts`); date-order choice for ambiguous dates; "today" = India day everywhere; Days to Renewal follows the renewal date and counts down daily. 12 checks |
| 11 | `cf035bf` | Import duplicates shown in the preview, user chooses, server refuses leftovers. 6 checks |
| 12 | `711ff8f` | Number fields: ranges (percent 0–100, money 0–1 trillion), strict parsing incl. Indian separators, whole-row validation; seat limit must be a whole number. 5 checks / 18 values |
| 13 | `29dca5a` | **H2** Imports and rescoring in ~12 ms slices; background rescoring from 2,000 accounts; one import per company. Measured: other company's p95 266 ms during a 4,000-row import |
| 14 | `00bc8ff` | **H1** `backup.mjs` (online, verified, uploads, manifest, rotation, off-site copy), `restore-test.mjs`, `restore.mjs`; `npm run db:backup`, `db:restore-test`. 10 checks |
| 15 | `b766a99` | Test fix: rule-rescoring check uses a valid value now that `1e308` is refused; observation tracker tooling added |
| 16 | `ed70dc9` | **OBS-0006** Red * on every required field, driven by the `required` attribute; missing `required` added where the server already insisted |
| 17 | `133a885` | **OBS-0014** `FilterBar`: filters apply on their own, Clear button, state in the URL (Platform Audit, Company Audit, Accounts, Dashboard) |
| 18 | `4ad24e1` | **OBS-0001** Super Admin recovery tool (`Recover-Super-Admin.cmd` → `recover-superadmin.mjs`) and plain-language guide |
| 19 | `c7954cf` | **OBS-0007 (part)** Super Admin edits a Company Admin's name and sign-in e-mail; new e-mail ends their sessions |
| 20 | `09d7273` | Observation tracker: batch 1 (Super Admin) with fix status |
| 21 | `bc89192` | **OBS-0009** Per-company retention after suspension, hourly check, verified backup before deletion into `data/archives/` with `deleted-data.json`, Super Admin "Back up and delete now" |
| 22 | `286972d` | Observation tracker: OBS-0009 status |
| 23 | `3f72ea7` | **OBS-0007** Plan tiers set the seat range (Starter 1–9, Growth 10–99, Enterprise 100+); downgrades allowed |
| 24 | `2f3d0e6` | **OBS-0008** Transfer never deletes (any receiver, reporting manager listed as fallback, Disable off by default); Delete user after hand-over with a reason, typed confirmation, backup and e-mail scrubbing |
| 25 | `38afe6c` | **OBS-0007 (downsizing)** Tick several accounts and reassign them to one owner, optionally with their children |
| 26 | `283833a` | Observation tracker: OBS-0007 and OBS-0008 status |
| 27 | `524ff5a` | Observation tracker: OBS-0413 (Company Admin lock-out) logged |
| 28 | `18dc276` | **OBS-0413** An admin password reset lifts the sign-in lock at once (audited) |
| 29 | `6bec288` | Documentation: this blueprint, the source listing, Admin Manual and User Guide 1.3 |
| 30 | `57b3a40` | `.gitignore`: `uploads/` → `/uploads/`, so the profile-photo route `app/uploads/avatars/[file]/route.ts` is in git; test `tests/repo-files-not-ignored.mjs` |
| 31 | `54af00f` | Days to Renewal has one source per account (read-only countdown while a Renewal Date is set); phase 8 test, 14 checks |
| 32 | `7c995b3` | **OBS-0413** Clearer lock message, *Locked until* badges, Unlock buttons (Company Admin and Super Admin), audited |
| 33 | `c60612e` | Observation tracker: OBS-0413 status |
| 34 | `185ceb6` | Documentation: Days to Renewal countdown and OBS-0413 Unlock in all manuals |
| 35 | `ededba4` | **Feature A** Recommended action per health rule: rule editor and list, *Health score explained*, Digest column and export; starter texts. Phase 9, 12 checks |
| 36 | `2e20abf` | **Feature B** Metric categories (registry, form, badge), *Drivers by category* on the account page, *Health drivers by category* on the Dashboard; starter categories and a one-off migration for existing metrics. Phase 10, 18 checks |
| 37 | `40dd2b9` | **Feature C** Alert workflow: `alerts` table, `syncAlerts` in the scoring transaction, Alerts page with filters and badge, acknowledge / resolve / suppress / reopen with audit, account-page section, Dashboard tile, Digest section and *Open Alerts* export sheet. Phase 11, 52 checks |
| 38 | `4b66c41` | **Feature D** Score-drop (trend) rules and alerts, daily rescore (`ensureFreshScores`, `SCORING_VERSION`), starter score-drop rule; migration test. Phases 12–13, 40 checks |
| 39 | (next commit) | Documentation: User Guide 1.4, Admin Manual (17 Dec evening), this blueprint 1.1, screenshots 64–77 (`docs/tools/capture-alerts-20261217.mjs`) |

### 6.3 Outside the repository (17 December 2026)

- **Tester hosting:** a separate checkout (`retentia-tester`) with its own demo database runs on port 3100 and is published through a Cloudflare quick tunnel by `start-retentia-tester.ps1` / `stop-retentia-tester.ps1`.
- **GitHub:** the repository was pushed to a private GitHub repository.
- **Documentation:** Admin Manual (17 Dec evening edition), Customer User Guide 1.4, this blueprint 1.1 and the source code listing.
- **Live database upgrade (17 Dec, 20:33 IST):** a verified backup (`data/backups/backup-2026-12-17T20-33-04-IST`) was taken before the first start of the new code; migrations 8–11 then ran on the live database.

---

## Part 7: Known limitations and open items

| Area | Item | Note |
|---|---|---|
| Scale | One Node.js process and one SQLite file | Fine for a pilot and small fleets; many simultaneous large companies would need a server database or several processes with a shared database |
| Security (not in the fix scope) | bcrypt cost 10 (12 recommended), session tokens stored unhashed, no absolute session lifetime, other sessions not signed out on a password change, no self-service "forgot password", import UI does not refuse empty or huge files early, inspection views are not logged | From the 16 Dec security review |
| Product | No e-mail or Slack delivery of the Digest or of alerts, no metrics API, no per-date metric value history (score history only), no task / notes module, no forced password expiry, no user invitation e-mails | By design so far |
| UI | Accounts list: the **Clear** link was client-side in an earlier build and kept stale select values (reported 15 Dec; the new `FilterBar` resets all fields) | Re-check after any filter change |
| Data | A demo Company Admin in the live database still uses an initial password that appeared in the 14 Dec manual | Left as is by decision; to be changed at that user's first sign-in |
| Time zone | "Today" is fixed to India time | Make it a company setting before serving clients in other time zones |
| Operations | The tester tunnel link changes on every start and depends on the PC staying on | Use a named tunnel or hosting for longer tests |
