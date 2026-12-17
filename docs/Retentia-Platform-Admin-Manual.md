# Retentia Platform Administration & Tenant Onboarding Manual

> **Audience:** Retentia platform owners (Platform Super Admin, `superadmin@platform.io`)
> **Product build:** Retentia 0.1.0 · Next.js 16 · SQLite (`better-sqlite3`) · runs locally
> **Edition:** 17 December 2026 (evening). Adds the 17 December features: the **Alerts** workflow, score-drop (trend) alerts, a recommended action per health rule, and metric categories with health drivers by category (Sections 1.1, 2.3, 4.3, 5.1, Appendix B). The morning edition added the 16 December release: one-time passwords and a forced password change at first sign-in, sign-in lockout, Super Admin authenticator-app sign-in and the recovery tool, browser security headers, input and number limits, India-time calendar dates, duplicate and date-order checks on import, red * on required fields, filters that apply on their own, plan tiers with seat ranges, editable Company Admin name and e-mail, per-company data retention with backup-before-delete, bulk account reassignment, transfer vs. delete user, the backup / restore scripts and hosting a tester copy. (14 December edition: customer Parent / Child hierarchies, the Dashboard, Amber naming, internal business-unit hierarchies, country fields and profile photos.) Appendix B lists every change.
> **Worked example:** onboarding the fictional client **Acme Cloud Corp** (all names, e-mail addresses and accounts in this manual are demo data)

## About this manual

This manual is the operating reference for the person who runs the Retentia platform itself: creating client companies (tenants), provisioning their first administrators, troubleshooting inside a client workspace, reading the audit trail and keeping the SQLite database safe. Every field name, button label, validation rule and message quoted here was taken from the live code (`app/`, `components/`, `lib/`, `proxy.ts`) and every screenshot was captured from the running application at 1440 × 900.

**Conventions**

| Convention | Meaning |
|---|---|
| **Bold** | A button, link, menu item or page title exactly as it appears on screen |
| `Code` | A field name, route, database column, audit action or file path |
| "Quoted text" | A message the application displays, word for word |
| ⚠️ | An action with security, data-loss or customer impact |

**Quick reference**

| Item | Value |
|---|---|
| Sign-in page | `http://localhost:3000/login` |
| Platform Console | `/platform` (Companies), `/platform/tenants/[id]`, `/platform/audit`, `/platform/settings` |
| Client workspace | `/w` and `/w/admin/...` |
| Seeded Super Admin | `superadmin@platform.io`; password from `SUPERADMIN_PASSWORD`, or a one-time password printed once at first start (a new password and an authenticator app are required at first sign-in) |
| Database file | `data/retentia.db` (+ `retentia.db-wal`, `retentia.db-shm`), override with `RETENTIA_DB_PATH` |
| Uploaded profile photos | `data/uploads/avatars/` (always beside the database file) |
| Idle timeout | 10 minutes, sliding (`SESSION_TTL_SECONDS = 600`) |
| Password policy | ≥ 8 characters, ≥ 1 uppercase letter, ≥ 1 number, ≥ 1 special character; every password handed to someone (generated, typed by an admin, or reset) works once and must be replaced at the next sign-in |
| Sign-in lockout | 5 failures for one e-mail, or 20 from one IP address, pause sign-in for 15 minutes |
| Super Admin second step | 6-digit code from an authenticator app (TOTP) at every sign-in |
| Super Admin locked out | `scripts\Recover-Super-Admin.cmd` on the server (Section 5.7) |
| Backups | `npm run db:backup`, `npm run db:restore-test`, `node scripts/restore.mjs` (Section 5.3) |
| Dates and "today" | Calendar dates; "today" is the India (IST, Asia/Kolkata) day |
| Plan tiers | Starter 1–9 seats, Growth 10–99, Enterprise 100–100,000 |

---

## Section 1: Platform Architecture, Security Model, Password Policy & 10-Minute Idle Timeout

### 1.1 Architecture at a glance

Retentia is a single Next.js 16 (App Router) application with React 19 server components, Tailwind CSS 4 and an embedded SQLite database accessed through `better-sqlite3`. There are no external services: no cloud database, e-mail, Slack or webhooks. Excel/CSV files are parsed in the browser with SheetJS (`@e965/xlsx`) and only the parsed rows are sent to the server.

| Layer | Where it lives | What it does |
|---|---|---|
| Request gate | `proxy.ts` (Next.js 16 renamed `middleware.ts` to `proxy.ts`) | Redirects requests without a session cookie to `/login` or `/session-expired`; slides the 10-minute cookie on every page request |
| Security headers | `next.config.ts` | Content-Security-Policy, X-Frame-Options, HSTS, Referrer-Policy, nosniff, Permissions-Policy, COOP on every response |
| Session & identity | `lib/auth.ts`, `lib/session-config.ts` | Creates, validates and destroys sessions; resolves the effective tenant (own tenant or the one being inspected); staged sign-in (`/set-password`, `/mfa`); `requireSuper()`, `requireTenant()`, `requireTenantAdmin()` guards |
| Sign-in protection | `lib/login-guard.ts`, `lib/totp.ts` | Failure counters and 15-minute locks per e-mail and per IP (`login_attempts`), sign-in audit; RFC 6238 authenticator codes for the Super Admin |
| Input limits | `lib/text-input.ts`, `lib/metric-utils.ts`, `lib/dates.ts` | Text length limits, formula-injection guard, strict number parsing with ranges, calendar-date parsing in India time |
| Company lifecycle | `lib/plans.ts`, `lib/retention.ts`, `instrumentation.ts` | Plan-tier seat ranges; delete-after-suspension periods, hourly retention check, verified backup before any deletion |
| Platform Console UI | `app/platform/*` | Companies, tenant detail, Platform Audit Log, Platform Settings |
| Client workspace UI | `app/w/*` | Overview, Dashboard, Accounts, Alerts, Digest & Action Report, My profile, Company Admin pages; a header bar with the user's name, designation, country badge and avatar on every page |
| Server actions | `app/actions/platform.ts`, `auth.ts`, `org.ts`, `accounts.ts`, `import.ts`, `config.ts`, `profile.ts`, `alerts.ts` | Every write; each one re-checks authorization on the server |
| Data scoping | `lib/scope.ts`, `lib/bu.ts` | Recursive-CTE visibility: own book + reporting subtree + granted internal business units (including all their sub-units) / accounts + every Child of a customer Parent account owned within the subtree, always constrained by `tenant_id` |
| Customer account hierarchy | `lib/hierarchy.ts`, `lib/hierarchy-shared.ts` | Parent / Child links on `accounts` (`parent_account_id`, `child_dimension_type`, `child_segment_label`): same-tenant, two-level and cycle checks (`assertValidParent`), ARR metric lookup and the family roll-up maths (`familyStats`) |
| Scoring | `lib/scoring.ts`, `lib/status.ts` | `score = clamp(base + Σ points of fired rules, 0, max(100, base))`, then Green/Amber/Red bands and rule flags. Score-drop rules compare the new score with the peak of the last N days and can only worsen the status. The stored status enum stays `green`/`yellow`/`red`; `lib/status.ts` displays `yellow` as **Amber** |
| Alerts | `lib/alerts.ts`, `lib/alert-shared.ts`, `lib/categories.ts` | `syncAlerts` runs inside every scoring transaction: opens, reopens (after a suppression ends) and auto-resolves alerts; `scopedAlerts` lists them with the same visibility as Accounts. `ensureFreshScores` rescores each company once a day (and after a scoring-version change) on its first signed-in request, so time-based alerts stay current. Metric categories and a rule's category (most frequent category of its metrics) |
| Reference data | `lib/countries.ts` | Static ISO-3166 country list (no network calls) used by user and business-unit country fields |
| Audit | `lib/audit.ts` | Writes `audit_log` rows with `scope` `platform` or `company` and the `via_impersonation` flag |
| Database | `lib/db.ts`, `lib/schema.sql` | Opens `data/retentia.db` in WAL mode with foreign keys on, applies the schema and additive migrations, seeds the Super Admin if none exists |

#### Route map

| Route | Who can open it | Purpose |
|---|---|---|
| `/login` | Anyone | Sign-in form; shows the expiry banner when `?reason=session_expired` |
| `/set-password` | A user half-way through sign-in | "Choose your password": required after a one-time or reset password, before anything else works |
| `/mfa` | The Super Admin half-way through sign-in | Authenticator set-up (first time) or the 6-digit code |
| `/session-expired` | Anyone | Clears the server-side session and both cookies, then redirects (HTTP 303) to `/login?reason=session_expired` |
| `/` | Signed-in users | Sends a Super Admin to `/platform`, everyone else (and an inspecting Super Admin) to `/w` |
| `/platform` | Super Admin | **Companies**: onboarding form and tenant directory |
| `/platform/tenants/[id]` | Super Admin | Tenant detail: profile & plan, Company Admins, **Inspect workspace →**, suspend/activate |
| `/platform/audit` | Super Admin | **Platform Audit Log** with company filter and text search |
| `/platform/settings` | Super Admin | **Platform Settings**: brand, domain, Super Admin identity, password |
| `/w`, `/w/dashboard`, `/w/accounts`, `/w/alerts`, `/w/digest`, `/w/profile` | Tenant users, inspecting Super Admin | Overview, Dashboard (charts + **Export to PDF**), Accounts (accepts `status`, `renewal`, `bu`, `owner` query parameters), Alerts (accepts `status`, `severity`, `owner`, `bu`, `category`, `kind`, `account`), Digest & Action Report, My profile; all scoped to each user's visibility |
| `/uploads/avatars/[file]` | Signed-in users of the same company (or the photo's owner) | Serves uploaded profile photos from `data/uploads/avatars/`; `401` without a session, `404` for another company's photo |
| `/w/admin/*` | Company Admins, inspecting Super Admin | Import, Users & Access, Roles & Business Units, Metric Registry, Health Rules, Scoring & Schedule, Company Audit Log |
| `/api/accounts/export`, `/api/digest/export`, `/api/template` | Signed-in tenant context (template: admins only) | `.xlsx` / `.csv` downloads; return `401 Unauthorized` without a valid session |

#### Data model (SQLite)

| Table | Key columns | Notes |
|---|---|---|
| `platform_settings` | `brand_name` (default `Retentia`), `brand_domain` (default `platform.io`) | Single row, `id = 1` |
| `tenants` | `name`, `slug` (unique), `status` (`active`/`suspended`), `plan_tier`, `seat_limit`, `report_schedule`, `base_score`, `green_min`, `yellow_min` (the Amber threshold), `renewal_window_days`, `stale_days`, `retention_days`, `suspended_at` | One row per client company. `retention_days` = days a company may stay suspended before its data is deleted (`NULL` = keep); `suspended_at` starts that clock |
| `users` | `tenant_id`, `email` (unique, case-insensitive), `password_hash`, `is_super_admin`, `is_company_admin`, `role_id`, `bu_id`, `reports_to`, `status` (`active`/`disabled`), `designation`, `joining_date`, `date_of_birth`, `gender`, `country`, `avatar_url`, `must_change_password`, `mfa_secret`, `mfa_enabled`, `mfa_last_step` | The Super Admin has `tenant_id = NULL` and `is_super_admin = 1`. `avatar_url` is a preset (`/avatars/preset-male-1.svg` …) or an upload (`/uploads/avatars/u<id>-<random>.png`). `must_change_password = 1` sends the user to `/set-password`; the `mfa_*` columns hold the Super Admin's authenticator key and the last code step used |
| `sessions` | `token`, `user_id`, `impersonate_tenant_id`, `expires_at`, `last_activity`, `stage` | Impersonation state lives on the session row. `stage` is `NULL` when fully signed in, `password` or `mfa` while a sign-in step is still open |
| `login_attempts` | `key` (`email:…` or `ip:…`), `fails`, `window_start`, `locked_until` | Sign-in failure counters and temporary locks; survive restarts |
| `app_meta` | `key`, `value` | Records one-off maintenance steps that already ran (for example the published-password rotation) |
| `roles` | `tenant_id`, `name` | Tenant-defined labels |
| `business_units` | `tenant_id`, `name`, `parent_bu_id` (→ `business_units.id`, `ON DELETE SET NULL`), `country`, `industry_sector` | Tenant-defined, nestable to any depth; the app refuses a parent that would create a loop |
| `accounts`, `metrics`, `metric_values`, `rules`, `score_history` | all carry `tenant_id` | Customer data, metric registry, rule engine and score history. `accounts.status` and `rules.flag` keep the values `green` / `yellow` / `red` (shown as Green / Amber / Red). `metrics.category` (`adoption`, `operational`, `engagement`, `sentiment`, `commercial`, `other`); `rules.recommendation`, `rules.raise_alert`, `rules.kind` (`metric` / `score_drop`), `rules.drop_points`, `rules.lookback_days` |
| `alerts` | `tenant_id`, `account_id`, `rule_id`, `rule_name`, `kind`, `severity` (`red`/`yellow`/`info`), `status` (`open`/`acknowledged`/`resolved`/`suppressed`), `trigger_summary`, `recommendation`, `category`, who/when columns for each step, `resolution_type`, `resolution_notes`, `suppression_reason`, `suppression_notes`, `suppressed_until`, `auto_closed` | One active (open or acknowledged) alert per account and rule, enforced by the partial unique index `idx_alerts_one_active`. Deleting a company or account deletes its alerts; deleting a rule keeps its alerts with `rule_id = NULL` (they are auto-resolved) |
| `user_bu_grants`, `user_account_grants` | `tenant_id`, `user_id`, `bu_id` / `account_id` | Extra cross-scope access |
| `audit_log` | `scope`, `tenant_id`, `account_id`, `actor_email`, `via_impersonation`, `action`, `details`, `created_at` | Append-only from the application's point of view |

Deleting a tenant row cascades (`ON DELETE CASCADE`) to its users, roles, business units, accounts, metrics, values, rules, history, grants and audit rows. Suspension is the normal way to switch a client off. Deletion happens only through data retention or **Back up and delete now** (Section 5.5), and always after a verified backup.

**Schema upgrades are additive.** On start-up `lib/db.ts` (and `npm run db:init`, via `scripts/init-db.mjs`) adds any missing column with `ALTER TABLE … ADD COLUMN`, so an existing database upgrades in place with no data rewrite. The 14 December release added the six `users` profile columns, the three `business_units` columns and the index `idx_bu_parent`; the 16 December release added `must_change_password`, the three `mfa_*` columns, `sessions.stage`, `tenants.retention_days` and `tenants.suspended_at`, and the `login_attempts` and `app_meta` tables. Companies that were already suspended when retention arrived count their period from the upgrade, so nothing is deleted by surprise. Take a backup (Section 5.3) before deploying a new build anyway.

### 1.2 Security model

**Tenant isolation.** Every query against customer data includes `tenant_id`. Ids that arrive from forms (role, business unit, manager, account) are re-checked against the acting tenant before use (`ownedId()` in `app/actions/org.ts`), so a crafted request cannot reference another company's records.

**Super Admin isolation.** The Platform Super Admin lives outside every tenant (`tenant_id = NULL`). No Company Admin screen or query can list, edit, downgrade or delete it, as Platform Settings states: "The Super Admin account lives outside every company and cannot be seen, edited, downgraded or deleted by any Company Admin."

**Business-unit roll-up stays inside the tenant.** Both the Accounts filter and unit grants expand a unit to its sub-units with a recursive CTE that is bound to the acting `tenant_id` at every step, so a parent can never pull in another company's units.

**Profile photos.** Uploads are limited to 2 MB and accepted only when the file's own bytes identify it as JPG, PNG or WebP (the extension and browser-supplied type are not trusted). Files get random names, the previous upload is deleted when a user changes their picture, and `/uploads/avatars/[file]` serves a photo only to a signed-in user of the same company (or its owner) with `X-Content-Type-Options: nosniff`. Profile edits are audited as `user.profile.update`, `user.avatar.upload`, `user.avatar.update` and `user.avatar.remove`; a date-of-birth change is logged as "updated" without the date.

**Credentials.** Passwords are hashed with bcrypt (cost 10). Session tokens are 32 random bytes (64 hex characters). Generated temporary passwords start with `Tmp-` followed by random characters, always meet the policy, are shown once and never stored in clear text.

**No published passwords, and every handed-over password works once.** There is no built-in Super Admin password: the first start uses `SUPERADMIN_PASSWORD` or prints a random one-time password once to the server log. Every password that one person gives another (the onboarding password, a new user's password, any **Reset password**) sets `must_change_password`: after that password is accepted the user lands on **Choose your password** (`/set-password`) and nothing else works until they choose their own. The new password must meet the policy, differ from the one they were given, and may never be one of the passwords once printed in older manuals or seed scripts. Choosing it signs them out of every other session and is audited as `user.password.set_first`. On the first start of this release, any account still on such a published password was given a random one-time password, written to a private file `one-time-passwords-<time>.txt` beside the database for the platform owner to hand over and then delete.

![First sign-in after a one-time password: the user must choose their own password, with the live policy checklist](screenshots/admin/31-set-password.png)

**Cookies.**

| Cookie | Purpose | Attributes |
|---|---|---|
| `retentia_session` | Opaque session token | `httpOnly`, `SameSite=Lax`, `path=/`, `maxAge=600` (slid on activity), `Secure` when `NODE_ENV=production` |
| `retentia_signed_in` | Browser-session marker used only to decide whether to show the expiry banner | `httpOnly`, `SameSite=Lax`, no `maxAge` (cleared when the browser closes or at sign-out) |

⚠️ The `Secure` flag is only set in production mode. Always serve a production deployment over HTTPS (`npm run build && npm start` behind a TLS proxy).

**Server-side authorization.** The proxy only checks that a cookie exists. The authoritative check happens in `getCtx()` for every page and every server action: the session row must exist, must not be past `expires_at`, must have had activity within the last 600 seconds, the user must be `active`, and (for tenant users) the tenant must be `active`. Platform actions call `requireSuper()`; a non-Super-Admin that reaches one is redirected to `/w`.

**Sign-in messages** (`app/actions/auth.ts`):

| Situation | Message |
|---|---|
| Unknown e-mail, wrong password, or an empty field | "Invalid email or password. Please try again." |
| User is disabled | "This user is disabled. Contact your company admin." |
| User's company is suspended | "Your company workspace is suspended. Contact the platform owner." |
| Too many failures (see below) | "Too many failed sign-in attempts. For your security, sign-in is paused for 15 minutes. Try again then, or ask a Company Admin or the platform Super Admin to unlock you sooner." (the same text for unknown e-mails, so it reveals nothing) |

The same generic message is used for an unknown e-mail and a wrong password, so the form does not reveal which e-mail addresses exist.

**Sign-in lockout and sign-in audit** (`lib/login-guard.ts`). Five failed attempts for one e-mail address lock that address for 15 minutes; twenty failures from one IP address (any e-mails, the pattern of password spraying) block that address for 15 minutes. While locked, even the right password is refused. Unknown e-mail addresses lock in exactly the same way and get a dummy bcrypt check, so neither the message nor the response time reveals whether an account exists. Counters live in the `login_attempts` table, so a restart does not reset them. A correct password clears the e-mail's counter. Every success (`auth.login.success`), failure with its reason (`auth.login.failure`: wrong password, unknown e-mail, user disabled, company suspended) and lock (`auth.login.locked`) is audited with IP address, browser and time: for company users in their company's Audit Log, for unknown e-mails and the Super Admin in the Platform Audit Log. The client IP is the last `X-Forwarded-For` entry, so a production server must sit behind a reverse proxy (or tunnel) that appends it.

**Unlocking before the 15 minutes are up.** A locked e-mail shows an amber *Locked until 2:32 PM* (India time) badge: in the company's **Users & Access** list and on the user's page, where the Company Admin selects **Unlock sign-in**; and on the platform company page for Company Admins, where the Super Admin selects **Unlock**. Unlocks are audited as `user.unlock` (company log for a Company Admin, platform log for the Super Admin). A password reset by either admin also lifts the lock and says so. The Super Admin's own lock is lifted with the recovery tool (Section 5.7).

![Fifth wrong password: the e-mail is locked for 15 minutes](screenshots/admin/30-login-locked.png)

**Super Admin authenticator-app sign-in (MFA).** After the password, the Super Admin must enter a 6-digit code from an authenticator app (RFC 6238: Google Authenticator, Microsoft Authenticator, 1Password and similar). Until then the Platform Console, inspection and every platform action are unavailable.

1. **First sign-in:** `/mfa` shows "Set up your authenticator app" with a new setup key, shown once. Add it in the app (**Add account → Enter a setup key**, time-based, account = the Super Admin e-mail) and type the code to confirm it (`auth.mfa.enrolled`). Write the key down and keep it somewhere safe: it lets you add Retentia to a new phone.
2. **Every later sign-in:** "Enter your sign-in code". The key is never shown again.
3. A code works once (a code read over someone's shoulder cannot be replayed). Five wrong codes lock sign-in for 15 minutes and end the half-finished session. Good and bad codes are in the Platform Audit Log (`auth.mfa.success`, `auth.mfa.failure`).
4. Lost phone: only from the server, with the recovery tool (Section 5.7). Company users are not affected by MFA.

![Super Admin first sign-in: authenticator set-up (the key is blurred in this manual)](screenshots/admin/32-mfa-setup.png)

**Browser security headers** (`next.config.ts`). Every response carries a Content-Security-Policy that allows only this site's own scripts, styles, images, connections and form posts, no plugins and no framing by other sites (`frame-ancestors 'none'`), plus `X-Frame-Options: DENY`, HSTS (one year), `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, a restrictive `Permissions-Policy` and `Cross-Origin-Opener-Policy: same-origin`. The `X-Powered-By` header is removed. Set `RETENTIA_HTTPS=1` when the site is served over HTTPS to add `upgrade-insecure-requests`.

**Input limits and spreadsheet safety.**

| Protection | Rule |
|---|---|
| Text length (`lib/text-input.ts`) | Names and short fields 200 characters, e-mail 254, descriptions 2,000, picklist options 4,000, child segment labels 60; bulk role / unit adds take at most 100 names. Over-long text is refused with a clear message, never silently cut |
| Formula injection | An account name or child segment that starts with `=`, `+`, `-`, `@` or a tab is refused in forms and import. CSV exports prefix any text cell that starts like a formula with an apostrophe, so Excel shows it as text. Excel exports shorten cells over Excel's 32,767-character limit and mark them as truncated |
| Numbers (`lib/metric-utils.ts`) | Percentages 0–100, money 0 to 1 trillion, other numbers within ± 1 trillion. Currency symbols (including `Rs.`, `INR`, `₹`), a trailing `%` and international (1,200,000) or Indian (12,00,000) separators are accepted; anything that could be misread is refused, not guessed (`1.200,50`, `1,2`, `(500)`, `12abc`, `1e308`, `Infinity`). Seat limits must be whole numbers |
| Dates (`lib/dates.ts`) | Renewal dates are calendar dates (`YYYY-MM-DD`), never shifted by a time zone. "Today" is the India calendar day everywhere (Overview, Dashboard, Digest, filters, file names) and timestamps are shown in IST |
| Heavy work (`lib/scoring.ts`) | Imports, **Recalculate all**, rule and setting changes and the daily renewal countdown run in slices of about 12 ms, so other companies are served in between. Companies with 2,000 or more accounts are rescored in the background after a rule or setting change; one import per company runs at a time |

![Sign-in page (/login)](screenshots/admin/01-login.png)

![A failed sign-in shows the generic credentials error and keeps the e-mail filled in](screenshots/admin/03-login-invalid-credentials.png)

On success the server returns the destination instead of redirecting, and the form performs a hard navigation (`window.location.replace`) to `/platform` for the Super Admin or `/w` for everyone else, so the very next request carries the new cookie. The button reads **Signing in…** and then **Redirecting…** while this happens. An already signed-in user who opens `/login` is sent straight to their home page.

### 1.3 Strong password policy

The policy is defined once in `lib/password-policy.ts` and shared by the browser and the server.

| Rule id | Checklist label shown under the field | Test |
|---|---|---|
| `length` | "At least 8 characters" | `pw.length >= 8` |
| `upper` | "At least 1 uppercase letter (A-Z)" | `/[A-Z]/` |
| `number` | "At least 1 number (0-9)" | `/[0-9]/` |
| `special` | "At least 1 special character (e.g. !@#$%^&*)" | any character that is not a letter, digit or whitespace |

The single error message for any failure is:

> "Password must be at least 8 characters long and include at least one uppercase letter, one number, and one special character."

**Where it is enforced**

| Form | Field | Blank allowed? | Server action |
|---|---|---|---|
| **Onboard a new company** (`/platform`) | `admin_password`, label "Initial password (blank = generate)" | Yes: a compliant temporary password is generated | `createTenantAction` |
| **Add user** (`/w/admin/users`) | `password`, label "Password (blank = generate)" | Yes | `createUserAction` |
| **Change password** (`/platform/settings`, `/w/profile`) | `next`, label "New password" | No | `changeOwnPasswordAction` |
| **Reset password** buttons | none | n/a | Always issue a generated, compliant one-time password |
| **Choose your password** (`/set-password`) | `next`, `confirm` | No | `setNewPasswordAction`: must also match the confirmation, differ from the one-time password and not be a published password |

In the browser the `PasswordInput` component ticks each rule green (✓) as it is met and sets the field's native validity, so the browser refuses to submit the form until all four rules pass (an optional field may be left empty). The server repeats the check and returns the same message, so a request that bypasses the browser is still rejected.

![Policy checklist on the onboarding form: "acme2026" meets the length and number rules but is missing an uppercase letter and a special character, so the form will not submit](screenshots/admin/05-create-tenant-weak-password.png)

![A compliant password ticks all four rules](screenshots/admin/06-create-tenant-strong-password.png)

> **Note:** the policy applies when a password is set or changed. Sign-in itself only compares the bcrypt hash, so a password set before the policy existed keeps working until it is next changed. Ask long-standing users to change their password once. Passwords that an admin typed or generated for someone are one-time passwords and must be replaced at the next sign-in anyway.

### 1.4 The 10-minute idle session timeout

Sessions use a **sliding inactivity window of 10 minutes** (`SESSION_TTL_SECONDS = 600` in `lib/session-config.ts`). Activity pushes the deadline out by another 10 minutes; 10 minutes without activity ends the session.

**How the window slides**

1. **Browser cookie.** `proxy.ts` re-issues `retentia_session` with a fresh `maxAge` of 600 seconds on every page request that is not a public page (`/login`, `/session-expired`) and not a Server Action POST.
2. **Server-side record.** `getCtx()` updates `sessions.last_activity` and `sessions.expires_at` on every authenticated page render and every server action.
3. **Expiry check.** If `expires_at` has passed, or more than 600 seconds have elapsed since `last_activity`, `getCtx()` deletes the session row (`invalidateSessionToken`), which also ends any tenant impersonation, and treats the request as signed out.

**What the user sees when the session expires**

1. The browser drops `retentia_session` once its 10-minute `maxAge` passes.
2. On the next request, `proxy.ts` finds no session cookie. Because the `retentia_signed_in` marker is still present (the user signed in during this browser session), it redirects to `/session-expired` instead of `/login`.
3. `/session-expired` deletes any server-side session row, clears both cookies and redirects with HTTP 303 to `/login?reason=session_expired`.
4. The sign-in card shows an amber banner: "Your session has expired after 10 minutes of inactivity. Please sign in again."

The same path is taken when the cookie is still present but the server-side record has lapsed: `requireCtx()` calls `redirectToLogin()`, which routes through `/session-expired` whenever either cookie is present. A visitor who never signed in (or who closed the browser, which clears the marker) simply lands on `/login` without the banner. Signing out with **Sign out** deletes the session row and both cookies and goes to `/login`.

![The session-expired banner at /login?reason=session_expired](screenshots/admin/02-login-session-expired.png)

**Operational notes**

| Behaviour | Detail |
|---|---|
| Impersonation ends with the session | `impersonate_tenant_id` is stored on the session row, so an expired session never resumes inside a client workspace |
| Suspension and disable are immediate | Suspending a company deletes every session of its users; disabling a user or resetting a password deletes that user's sessions |
| Form-only activity | Submitting forms (Server Actions) refreshes the server-side record but not the browser cookie, which is refreshed on the next page load. During long data-entry sessions, clicking any navigation link keeps both in step |
| Expired rows | Lapsed session rows are deleted opportunistically every time someone signs in |
| Upgrading old databases | A database created before `last_activity` existed is migrated automatically and all old sessions are dropped, so everyone signs in again under the 10-minute policy |

---

## Section 2: Step-by-Step Client Tenant Onboarding & Account Provisioning

This section walks through a complete onboarding of the fictional client **Acme Cloud Corp**. Follow the same steps for a real client.

**Acme Cloud Corp onboarding plan**

| Item | Value used in this walkthrough |
|---|---|
| Company name | Acme Cloud Corp (slug generated: `acme-cloud-corp`) |
| Plan tier / seats | Growth, 15 seats at creation, raised to 20 |
| Primary Company Admin | Rachel Kim, `rachel.kim@acmecloud.demo` (initial password typed by the platform owner and shared privately; it works once) |
| Second Company Admin | Daniel Ortiz, `daniel.ortiz@acmecloud.demo` (generated temporary password) |
| Roles | Executive / CXO, VP of Customer Success, CSM |
| Business units | Enterprise, Mid-Market |
| Users | Thomas Grant (Executive / CXO) → Elena Park (VP of Customer Success) → Marcus Webb (CSM, Enterprise) and Aisha Patel (CSM, Mid-Market) |
| Initial data | `docs/samples/acme-cloud-corp-accounts.xlsx`: 6 accounts with the six starter metrics |

### 2.1 Before you start

1. Confirm the client's legal company name, plan tier and number of licensed seats.
2. Collect the name and work e-mail of the person who will be the client's **Company Admin**. E-mail addresses are unique across the whole platform, so the same address cannot be used in two companies.
3. Decide how the first password will be delivered. Either type a compliant initial password and share it through a separate secure channel, or leave the field blank and copy the generated temporary password from the success message (it is shown once and never stored in clear text). Either way it is a **one-time password**: the Company Admin must choose their own at their first sign-in.
4. Agree the **data retention** term in the client agreement: how many days after suspension (for example at the end of the contract) their data may be kept before it is deleted. Leave it blank only if the client's data must be kept until you delete it by hand.
5. Pick the plan tier that matches the number of licensed seats: **Starter** 1–9, **Growth** 10–99, **Enterprise** 100–100,000.
6. Take a database backup (Section 5.3) if this is the first onboarding after an upgrade.

### 2.2 Sign in to the Platform Console

1. Open `/login`, enter `superadmin@platform.io` and the Super Admin password, and click **Sign in**. Then enter the 6-digit code from your authenticator app (Section 1.2) and click **Verify and continue**.
2. You land on **Companies** (`/platform`). The left navigation shows **Companies**, **Platform Audit Log** and **Platform Settings**, the brand name and "Platform Console · platform.io", and your name and e-mail with **Sign out**.

![Platform Console, Companies: the onboarding form and the tenant directory](screenshots/admin/04-platform-overview.png)

The tenant directory lists every company, newest first:

| Column | Meaning |
|---|---|
| **Company** | Name (links to the tenant detail page) and slug |
| **Status** | **Active** or **Suspended**; a suspended company with a delete-after period also shows "Data deleted {date}" in red |
| **Plan** | Starter, Growth or Enterprise |
| **Seats** | Active users / seat limit; shown in red when the limit is reached |
| **Accounts** | Number of customer accounts in the tenant |
| **Company Admins** | E-mail addresses of all users with the Company Admin flag |
| **Created** | Creation date and time |

### 2.3 Create the client tenant

In the **Onboard a new company** card:

| Field label | Form field | Rules |
|---|---|---|
| **Company name** | `name` | Required: "Company name is required." |
| **Plan tier** | `plan_tier` | **Starter (1–9 seats)**, **Growth (10–99 seats)** or **Enterprise (100+ seats)**; default Starter. Picking a tier moves the seat limit to that tier's minimum |
| **Seat limit** | `seat_limit` | Required whole number inside the tier's range, for example "Seat limit for Growth must be 10 to 99." |
| **Delete data after suspended for (days)** | `retention_days` | Whole number 1–3,650 (default 30), as agreed with the client. Blank = keep until you delete it: "Delete-after days must be a whole number from 1 to 3,650 (or blank to keep)." |
| **Company Admin name** | `admin_name` | Required |
| **Company Admin email** | `admin_email` | Must look like an e-mail address and be unused: "A valid Company Admin name and email are required." / "That email is already in use." |
| **Initial password (blank = generate)** | `admin_password` | Optional; if given it must meet the password policy |

1. Enter **Company name** `Acme Cloud Corp`, choose **Plan tier** `Growth` (the seat limit jumps to 10), set **Seat limit** to `15` and **Delete data after suspended for (days)** to the agreed term.
2. Enter **Company Admin name** `Rachel Kim` and **Company Admin email** `rachel.kim@acmecloud.demo`.
3. Type an initial password and watch the checklist. With `acme2026` two rules stay grey and the browser will not submit (see Section 1.3). Add an uppercase letter and a special character; all four rules turn green. (This manual never prints the password used.)
4. Click **Create company**.

What happens on the server (`createTenantAction`), in one transaction:

1. A URL slug is generated from the name (lower-case, non-alphanumerics replaced by `-`, at most 40 characters). If the slug already exists, `-2`, `-3`, … is appended.
2. The `tenants` row is inserted with the plan, seat limit and delete-after period and the default scoring settings (base score 100, Green ≥ 70, Amber ≥ 40, renewal window 90 days, stale after 30 days, weekly report).
3. The **starter configuration** is applied (below).
4. The Company Admin user is created with `is_company_admin = 1` and `must_change_password = 1`. This user occupies one seat.
5. An audit row `tenant.create` is written with the name, plan, seats, delete-after days and admin e-mail.

The success message reads "Created Acme Cloud Corp. Company Admin: rachel.kim@acmecloud.demo". When the password field was left blank it continues " / temporary password: Tmp-…". Copy that password now; it is not shown again.

![The current onboarding form: plan tiers show their seat ranges, and the delete-after period is set per company. Required fields carry a red *](screenshots/admin/33-onboard-plan-retention.png)

![Acme Cloud Corp created: the form resets and the new company appears at the top of the directory (captured before the plan-range and retention fields were added)](screenshots/admin/07-create-tenant-success.png)

If an e-mail is already registered anywhere on the platform the form keeps your input and reports "That email is already in use.":

![Duplicate e-mail rejected](screenshots/admin/08-create-tenant-duplicate-email.png)

**Starter configuration created for every new company** (`lib/tenant-setup.ts`). It is ordinary tenant data that the Company Admin can edit or delete.

| Starter metric | Type / format | Direction | Updated by | Category |
|---|---|---|---|---|
| Adoption | Quantitative, percent | Higher is better | Import / Admin | Adoption |
| Days to Renewal | Quantitative, number | Higher is better | Import / Admin | Commercial |
| NPS | Quantitative, number | Higher is better | Import / Admin | Sentiment |
| Open Escalations | Quantitative, number | Lower is better | Import / Admin | Operational |
| Customer Sentiment | Qualitative, picklist (Advocate, Positive, Neutral, At-Risk, Detractor) | Higher is better | CSM & Manager | Sentiment |
| Executive Sponsor Engaged | Qualitative, boolean | Higher is better | CSM & Manager | Engagement |

| Starter rule | Points | Flag | Alert | Recommended action |
|---|---|---|---|---|
| Renewal at risk: renewal inside 90 days with weak adoption or negative sentiment | −30 | Red | Yes | Book a renewal risk review with the executive sponsor this week and agree a recovery plan before the renewal date. |
| Low adoption (Adoption < 40) | −20 | Amber | Yes | Run an adoption workshop and share a usage plan with the customer's admins within 14 days. |
| Negative sentiment (At-Risk or Detractor) | −15 | none | No | Call the main contact to understand the concern and log the agreed next steps. |
| NPS detractor territory (NPS < 0) | −10 | none | No | Follow up on the NPS feedback personally and close the loop with what will change. |
| Multiple open escalations (≥ 2) | −15 | Amber | Yes | Review open escalations with Support and send the customer a dated resolution plan. |
| No executive sponsor engagement | −10 | none | No | Schedule an executive business review to re-engage the sponsor this quarter. |
| Sharp health drop: 20+ points in 7 days (score-drop rule) | 0 | Red | Always | Investigate adoption and support issues; schedule a recovery call within 48 hours. |

Companies created before 17 December keep their own rules: the upgrade did not add the score-drop rule to them, gave their existing rules no recommended action, turned on alerts for every rule that has an Amber or Red flag, and set categories only on metrics whose names exactly match a starter metric (the rest are *Other*). The *Customer User Guide* (sections 2.3 and 3.8) explains how the client changes these.

![The tenant directory after onboarding: Acme Cloud Corp, Growth, 1 / 15 seats](screenshots/admin/09-tenant-directory.png)

> Any e-mail address that is not demo data has been redacted in the screenshots of this manual.

### 2.4 Configure the tenant on its detail page

Click **Acme Cloud Corp** in the directory to open `/platform/tenants/[id]`.

![Tenant detail for Acme Cloud Corp](screenshots/admin/10-tenant-detail.png)

The header shows the company name, "Created … · N accounts · N metrics · N rules", the status pill and two actions:

| Control | Effect |
|---|---|
| **Inspect workspace →** | Enters the client workspace as the Super Admin (Section 4) |
| **Suspend company** | Two-step: the first click arms the button, which reads **Click again to confirm** for 4 seconds; the second click suspends. All sessions of the company's users are deleted and its users can no longer sign in. The suspension date is recorded and starts the delete-after clock. Audit: `tenant.suspend` |
| **Activate company** | Shown instead while suspended; restores access and stops the delete-after clock. Audit: `tenant.activate` |

Under the title a status line explains what will happen to the data: "No delete-after period set.", "If suspended, its data is deleted N days later (after an automatic backup).", or, once suspended, "Suspended {date}. All its data will be deleted on {date} (N days), after an automatic backup."

![The armed Suspend button: nothing happens unless it is clicked again within 4 seconds](screenshots/admin/13-tenant-suspend-confirm.png)

**Company profile & plan.** Edit **Company name**, **Plan tier**, **Seat limit (used: N)** and **Delete after suspended (days)** (blank shows "keep"), then click **Save** ("Saved."). The seat limit must sit inside the tier's range; picking another tier moves it to that tier's minimum. The change is audited as `tenant.update` with `from` and `to` values, including the delete-after days.

**Downgrades are allowed (downsizing).** You may move a client to a smaller tier, or a lower seat limit, even when more users are active than the new limit. Nobody is disabled: the form warns "N users are active: no one new can be added or re-enabled until it drops to M.", and new users and re-enabling are blocked until the client disables or deletes enough users. Older companies whose seat limit is outside their tier's range can still be renamed.

![Tenant detail today: plan tier with its seat range, the delete-after field, the status line, Edit links on Company Admins and the Delete card at the bottom](screenshots/admin/34-tenant-detail-plan-retention.png)

In the walkthrough the seat limit was raised from 15 to 20:

![Seat limit raised to 20 and saved](screenshots/admin/11-tenant-plan-saved.png)

### 2.5 Provision Company Admins

The **Company Admins** card lists every user of the tenant with the admin flag, with three actions per row:

| Button | Effect | Message | Audit action |
|---|---|---|---|
| **Disable** / **Enable** | Sets the user's status; disabling deletes their sessions. Enabling is refused when the tenant is at its seat limit | "{email} disabled." / "{email} enabled." / "Seat limit reached (N)." | `user.disable` / `user.enable` |
| **Reset password** | Generates a compliant one-time password and signs the user out everywhere; they must choose their own at the next sign-in | "Temporary password for {email}: Tmp-…" | `company_admin.reset_password` |
| **Revoke admin** | Removes the Company Admin flag (the user remains a normal user) | "{email} is no longer a Company Admin." | `company_admin.revoke` |

**Correct a Company Admin's name or sign-in e-mail.** Click **Edit** beside the name, change **Name** or **Sign-in email**, and click **Save**. The e-mail must stay unique ("That email is already used by another user.") and is stored in lower case. A new e-mail signs the person out everywhere; they sign in again with the new e-mail and the same password ("Saved. {name} now signs in with {email}."). Audit: `company_admin.update` with before and after. Calls for another company's users, or by anyone but the Super Admin, are refused.

![Editing a Company Admin's name and sign-in e-mail](screenshots/admin/35-company-admin-edit.png)

**Create new Company Admin.** Enter **Full name** and **Email**, click **Create admin**. The server checks the e-mail format ("Name and a valid email are required."), uniqueness ("That email is already in use.") and seats ("Seat limit reached (N). Raise the limit first."). On success: "Company Admin created: {email} / temporary password: Tmp-…" (a one-time password). Audit: `company_admin.create`.

**Promote an existing user.** Choose an active, non-admin user in **Select user…** and click **Assign as Company Admin**: "{email} is now a Company Admin." Audit: `company_admin.assign`.

In the walkthrough Daniel Ortiz was added as a second Company Admin, so Acme is never left without an administrator:

![Second Company Admin created with a generated temporary password](screenshots/admin/12-tenant-company-admin-created.png)

> **Good practice:** keep at least two Company Admins per client. If the list is empty the card shows "No Company Admin. Create or assign one below."

### 2.6 Provision the client's roles, teams and users

The Company Admin normally does this after signing in at `/w`. During a white-glove onboarding the platform owner can do it on the client's behalf through **Inspect workspace →** (Section 4); every change is then recorded with the Super Admin as actor and flagged as inspection.

**Step 1: Roles & Business Units** (`/w/admin/org`). Type one or several comma-separated names and click **Add**. Acme received the roles `Executive / CXO, VP of Customer Success, CSM` ("Added 3 role(s).") and the business units `Enterprise, Mid-Market` ("Added 2 business unit(s)."). Roles and units are labels that feed every dropdown; deleting one clears it from users and accounts without deleting them.

![Roles and Business Units for Acme Cloud Corp](screenshots/admin/15-impersonation-roles-bus.png)

**Step 2: Users & Access** (`/w/admin/users`). The subtitle shows seat usage, for example "6 of 20 seats used (Growth plan)". Fill in the **Add user** card:

| Field label | Form field | Notes |
|---|---|---|
| **Name** | `name` | Required |
| **Email** | `email` | Required, unique platform-wide |
| **Role** | `role_id` | Tenant role, optional |
| **Business Unit** | `bu_id` | Primary unit, optional |
| **Reports to** | `reports_to` | Manager; "— (top of hierarchy)" for the most senior person |
| **Password (blank = generate)** | `password` | Optional; must meet the policy if given |
| **Company Admin** | `is_company_admin` | Checkbox |

Click **Add user**. Messages: "User created: {email}" (plus " / temporary password: Tmp-…" when generated), "Name and a valid email are required.", "That email is already in use.", or, when the tenant is full, "Seat limit reached (used/limit). Ask the platform owner to raise your plan's seat limit."

Create users top-down so each manager exists before their reports. For Acme: Thomas Grant (Executive / CXO, top of hierarchy), Elena Park (VP of Customer Success, reports to Thomas), Marcus Webb (CSM, Enterprise, reports to Elena) and Aisha Patel (CSM, Mid-Market, reports to Elena).

![Adding the last CSM; the generated temporary password is shown in the success message](screenshots/admin/16-impersonation-add-user.png)

![The resulting reporting hierarchy (unlimited depth)](screenshots/admin/17-impersonation-hierarchy.png)

Each user's detail page (`/w/admin/users/[id]`) adds **Profile & reporting line** (with loop prevention: "Reports To would create a loop in the hierarchy."), **Additional access (cross-scope)** for extra business units or specific accounts (**Save additional access**), **Reset password**, **Disable (no transfer)** / **Enable**, **Transfer accounts & direct reports** and **Delete user**. Transfer never deletes anyone, and a user can be deleted only after everything they own has been transferred. The Customer User Guide (section 2.2) walks through both; in short:

| Card | What it does | Rules | Audit |
|---|---|---|---|
| **Transfer accounts & direct reports** | Moves all owned accounts and direct reports to one person, for a promotion, a team or project move, leave, training or an exit | Any active user can receive; the reporting manager is listed first as "(reporting manager)" but never pre-selected. **Disable {name} afterwards** is off by default. "Transferred N account(s) and M direct report(s) to {name}." | `user.offboard_transfer` |
| **Delete user** | Removes the person and their sign-in e-mail from the database | Refused until accounts and direct reports are transferred; a **Reason** is required (Promotion, Transfer, Assigned a different project, Employee exit, Leave, Other + details); type the e-mail to confirm; not yourself; not the last active Company Admin. A verified backup is taken first; the audit log keeps the name as "deleted user ({name})"; the photo is removed | `user.delete` with reason and backup folder |

### 2.7 Load and verify the initial Excel data

**Step 3: Import Excel / CSV** (`/w/admin/import`). Only Company Admins (and an inspecting Super Admin) can import.

1. **1 · Choose a file**: select `.xlsx`, `.xls` or `.csv`. The file is parsed in the browser: "acme-cloud-corp-accounts.xlsx: 6 data row(s), 10 column(s)."
2. **2 · Map columns**: columns are auto-matched by name. `Account Name`, `Account Owner`, `Business Unit` and `Renewal Date` map to account fields; columns whose names equal a metric map to that metric. Owner values are matched to users by e-mail or name, and business-unit values to units by name (or **create unit**). An unmapped column can become a new metric with **+ New metric**. The checkbox "Blank cells clear existing values (default: blanks are ignored)" controls blanks.
3. **3 · Import**: click **Import N row(s)**. Accounts are matched by name (case-insensitive): existing ones are updated, new ones created, and scores recalculate automatically.

![Column mapping for the Acme sample file](screenshots/admin/18-impersonation-import-mapping.png)

![Owner and unit value mapping, and the result: "Import complete: 6 created · 0 updated · 0 unchanged · 0 issue(s)"](screenshots/admin/19-impersonation-import-result.png)

Two checks happen before anything is imported. **Duplicate names:** every account name that appears more than once (ignoring case and spacing) is listed with each row's values; the import stays blocked until a row is chosen for each name, or the name is skipped (shortcuts: keep the first / keep the last / skip all). Nothing is merged silently, and the server refuses duplicates that still arrive. **Ambiguous dates:** if a renewal date such as `03/04/2027` can be read two ways, the preview asks how dates are written in the file (day first for India / UK, month first for US) and shows how sample rows will be saved. Impossible dates and two-digit years are refused.

Row-level problems never abort the whole file; they are listed, for example "Row 4 (Name): unknown owner — skipped" or a value error such as "\"abc\" is not a valid number for NPS". Every value of a row is checked before the row is written, so a row with one bad number is skipped as a whole instead of being half-imported. Up to 50,000 rows per file are accepted ("Too many rows (max 50,000 per file)."), and one import per company runs at a time.

**Step 4: Verify.** Open **Overview** and **Accounts** and check the counts and health against the client's expectations:

![Acme Overview after import: 6 accounts, 3 Green, 3 Red, 3 renewals inside 90 days](screenshots/admin/20-impersonation-overview-scored.png)

![Acme Accounts list](screenshots/admin/21-impersonation-accounts.png)

Note that **Lumen Edu Group** scores 70 (inside the Green band) but is shown **Red**: the rule "Renewal at risk" fired and its Red flag escalates the status. Flags can only make a status worse, never better. This is the expected behaviour and a useful point to explain to the client.

### 2.8 Hand over to the client

1. Exit inspection with **Exit to Platform Console** (Section 4.4).
2. Send the Company Admin their e-mail address and initial or temporary password through a secure channel, and the sign-in URL.
3. Tell them the password works once: at the first sign-in Retentia asks them to choose their own (**Choose your password**), which must meet the policy.
4. Confirm the audit trail (Section 5.1).

### 2.9 Onboarding checklist

| ✔ | Step | Where | Audit action to expect |
|---|---|---|---|
| ☐ | Company created with plan, seats and delete-after period | `/platform` | `tenant.create` |
| ☐ | Plan/seats adjusted if needed | `/platform/tenants/[id]` | `tenant.update` |
| ☐ | Second Company Admin created or promoted | `/platform/tenants/[id]` | `company_admin.create` / `company_admin.assign` |
| ☐ | Roles and business units created | `/w/admin/org` | `role.create`, `bu.create` |
| ☐ | Users created with reporting lines | `/w/admin/users` | `user.create` |
| ☐ | Initial data imported and scores verified | `/w/admin/import`, `/w` | `account.import`, `import.complete` |
| ☐ | Inspection exited | banner | `tenant.inspect.exit` |
| ☐ | Credentials delivered securely | outside the app | `user.password.set_first` and `auth.login.success` when the client signs in |

---

## Section 3: Role-Based Access Control (RBAC) Matrix

### 3.1 How Retentia decides what someone can do

Retentia has two kinds of "role", and it is important not to confuse them:

1. **Permission levels** that the code checks: the Platform **Super Admin** flag (`is_super_admin`), the **Company Admin** flag (`is_company_admin`, called "Client Admin" in this manual), and the **reporting hierarchy** (`reports_to`). Anyone with at least one direct report is a **people leader**.
2. **Role names** such as "CSM" or "Executive / CXO" that each client defines under **Roles & Business Units**. They are labels for display, filters and import; they grant nothing on their own.

So a "CSM" in this matrix is an individual contributor without direct reports, and an "Executive / CXO" is a person at the top of the reporting tree (a people leader whose subtree covers the company) who is not a Company Admin. If the client ticks **Company Admin** for their CXO, that person gets the Client Admin column instead.

**Visibility rule** (`lib/scope.ts`): a non-admin sees their own book + every account owned by anyone in their reporting subtree (unlimited depth) + accounts in additionally granted internal business units (a granted unit includes every sub-unit beneath it) + individually granted accounts + **every Child account of a customer Parent account owned by them or anyone in their subtree**, even when the Child has a different (exception) CSM. The reverse does not apply: an exception CSM who owns only a Child sees that Child (with the Parent's name as read-only context), not the Parent or its siblings. Company Admins and an inspecting Super Admin see the whole tenant. Visibility is always constrained to one `tenant_id`.

### 3.2 RBAC matrix

Legend: ✅ allowed · ◐ limited to their visibility scope · ❌ not available

| Capability | Super Admin | Client (Company) Admin | CSM (no direct reports) | Executive / CXO (top of hierarchy, not admin) |
|---|---|---|---|---|
| **Platform Console** | | | | |
| Open `/platform`, list all companies | ✅ | ❌ (redirected to `/w`) | ❌ | ❌ |
| Create, rename, re-plan, change seats and delete-after period of a company | ✅ | ❌ | ❌ | ❌ |
| Suspend / activate a company | ✅ | ❌ | ❌ | ❌ |
| **Back up and delete now** (a whole company) | ✅ | ❌ | ❌ | ❌ |
| Create, promote, revoke, disable/enable, reset Company Admins; edit their name and sign-in e-mail | ✅ | ❌ | ❌ | ❌ |
| Inspect (impersonate) a client workspace | ✅ | ❌ | ❌ | ❌ |
| Platform Audit Log | ✅ | ❌ | ❌ | ❌ |
| Platform Settings (brand, domain, Super Admin login) | ✅ | ❌ | ❌ | ❌ |
| **Workspace: viewing** | | | | |
| Overview, Accounts, Digest & Action Report | ✅ while inspecting (whole tenant) | ✅ whole tenant | ◐ own book + grants | ◐ whole subtree + grants |
| Dashboard charts and **Export to PDF** | ✅ while inspecting (whole tenant) | ✅ whole tenant | ◐ own book + grants | ◐ whole subtree + grants |
| Account detail and per-account audit trail | ✅ while inspecting | ✅ | ◐ | ◐ |
| Export accounts / digest (`.xlsx`, `.csv`) | ✅ while inspecting | ✅ | ◐ | ◐ |
| **Workspace: account data** | | | | |
| Create account records, edit name/owner/unit/renewal and the customer Parent / Child hierarchy | ✅ while inspecting | ✅ | ❌ ("Only Company Admins and people leaders can create accounts.") | ◐ within subtree |
| Assign account owner | ✅ any user | ✅ any user | ❌ | ◐ users in own subtree ("You can only assign owners within your team.") |
| Bulk reassign ticked accounts to one owner | ✅ while inspecting | ✅ any active user | ❌ | ◐ visible accounts, owners in own subtree |
| Update metrics marked **CSM & Manager updatable** | ✅ | ✅ | ◐ visible accounts | ◐ visible accounts |
| Update metrics marked **Import / Admin only** | ✅ | ✅ | ❌ ("{metric} is updated via data import / admin only.") | ❌ |
| Delete an account (its Child accounts become top-level; nothing else is deleted) | ✅ while inspecting | ✅ | ❌ | ❌ |
| See every Child of a Parent account they (or their subtree) own | ✅ | ✅ | ◐ when they own the Parent | ◐ when anyone in their subtree owns the Parent |
| Keep a Child's CSM inherited from a Parent owner outside their team | ✅ | ✅ | ❌ | ◐ the Parent's own CSM only |
| **Workspace: administration** (`/w/admin/*`) | | | | |
| Import Excel / CSV, download template | ✅ while inspecting | ✅ | ❌ | ❌ |
| Users & Access (create, edit, grants, disable, reset, transfer) | ✅ while inspecting | ✅ (cannot disable themself or remove their own admin flag) | ❌ | ❌ |
| Delete a user (after transfer, with a reason) | ✅ while inspecting | ✅ (not themself, not the last active Company Admin) | ❌ | ❌ |
| Roles & internal Business Units (incl. nesting units, unit country and industry sector) | ✅ while inspecting | ✅ | ❌ | ❌ |
| Set a user's designation and country | ✅ while inspecting | ✅ | ❌ | ❌ |
| Metric Registry, Health Rules, Scoring & Schedule, Recalculate all | ✅ while inspecting | ✅ | ❌ | ❌ |
| Company Audit Log | ✅ while inspecting | ✅ | ❌ | ❌ |
| **Own account** | | | | |
| Change own password (policy enforced) | ✅ Platform Settings | ✅ My profile | ✅ My profile | ✅ My profile |
| Authenticator-app code at sign-in | ✅ required | ❌ not used | ❌ not used | ❌ not used |
| Edit own profile details and photo / avatar | ❌ (not while inspecting) | ✅ My profile | ✅ My profile | ✅ My profile |
| Seat consumed in the tenant | ❌ (outside every tenant) | ✅ | ✅ | ✅ |

Non-admins who open an admin URL directly are redirected to `/w`; tenant users who open `/platform` are redirected to `/w` as well.

### 3.3 The matrix applied to Acme Cloud Corp

| Person | Role label | Company Admin | Direct reports | Effective column | Sees |
|---|---|---|---|---|---|
| Rachel Kim | — | Yes | 0 | Client Admin | All 6 accounts, all admin pages |
| Daniel Ortiz | — | Yes | 0 | Client Admin | All 6 accounts, all admin pages |
| Thomas Grant | Executive / CXO | No | 1 (Elena) | Executive / CXO | All 6 accounts (Marcus's and Aisha's books roll up through Elena) |
| Elena Park | VP of Customer Success | No | 2 | People leader | All 6 accounts; can create/edit accounts and assign them to Marcus or Aisha |
| Marcus Webb | CSM | No | 0 | CSM | His 3 Enterprise accounts |
| Aisha Patel | CSM | No | 0 | CSM | Her 3 Mid-Market accounts |

To let Marcus cover Aisha's accounts during leave, a Company Admin opens his user page and adds the **Mid-Market** unit under **Additional access (cross-scope)**; to remove it, clear the selection and **Save additional access**.

---

### 3.4 Internal Business Units vs. customer Parent / Child account hierarchies

Retentia keeps two hierarchies apart. Confusing them is the most common onboarding mistake, so check which one a client means:

| | Internal Business Units | Customer Parent / Child accounts |
|---|---|---|
| Describes | The **client's own** organization (CS teams, regions, pods) | The **client's customer** (a parent company and its subsidiaries, regions or verticals) |
| Table / columns | `business_units` (`parent_bu_id`, `country`, `industry_sector`); `accounts.bu_id`, `users.bu_id` | `accounts.parent_account_id`, `accounts.child_dimension_type`, `accounts.child_segment_label` |
| Managed in | `/w/admin/org` (Client Admins) | Accounts → New / Edit account → *Customer account hierarchy* (Client Admins and people leaders), or import columns *Parent Account Name* / *Child Segment Label* |
| Depth | Unlimited | Two levels: Parent → Children |
| Grants visibility through | `user_bu_grants` (a granted unit includes its sub-units) | Owning the Parent: the owner and their reporting subtree see every Child |

**Data model and migration.** `parent_account_id INTEGER NULL REFERENCES accounts(id) ON DELETE SET NULL` (indexed as `idx_accounts_parent` on `(tenant_id, parent_account_id)`), `child_dimension_type TEXT NULL` (on a Parent: *Geography*, *Region*, *Business Unit*, *Industry Vertical* or custom text) and `child_segment_label TEXT NULL` (on a Child: *Germany*, *North*, *Automobile* …). `lib/db.ts` adds them with additive `ALTER TABLE … ADD COLUMN` statements on first start (migration version 3); `lib/schema.sql` has them for fresh installs. Existing accounts stay top-level (`NULL`), so nothing changes until someone links an account.

**Server-side guarantees** (`app/actions/accounts.ts`, `app/actions/import.ts`, `lib/hierarchy.ts`):

| Check | Error shown |
|---|---|
| Parent must exist in the **same tenant** and be visible to the actor | *Parent account not found in this company.* |
| An account cannot be its own parent | *An account cannot be its own parent.* |
| No cycles: the parent cannot be one of the account's descendants | *That would create a circular hierarchy: the chosen parent sits under this account.* |
| Two levels: the parent must be top-level | *"‹name›" is itself a Child account. Choose a top-level / Parent account.* |
| An account with children cannot become a Child | *This account is a Parent of N child account(s), so it cannot become a Child …* |
| Owner: the actor's team, the current owner, or the Parent's CSM (inheritance) | *You can only assign owners within your team.* |

**CSM inheritance.** Choosing a Parent pre-fills the Child's owner with the Parent's CSM (*Defaulted to Parent Account CSM — you can override below as an exception.*); the admin may keep it or pick an exception CSM. When a Parent's owner changes, the optional *Also update child accounts that currently share this CSM* moves only the children whose owner equals the old Parent owner; exception CSMs are untouched. Import applies the same default to **new** children that have no owner in the file.

**Audit trail.** Hierarchy changes are written as `account.create` / `account.update` (for example *Created as Child of Bluefin Logistics - HQ (China); CSM Sofia Martinez (exception to Parent CSM)*, *Parent account: — (top-level) → …*, *Child segment: … → …*), cascaded owner moves as one `account.update` per child (*followed Parent account CSM change*), and import links as `account.import` (*Linked as Child of …*). Labels in the UI were also tidied: account forms, filters, export, Overview and Dashboard now say **Internal Business Unit** wherever they mean `business_units`.

**Roll-ups never double-count.** Overview, Accounts totals and Dashboard charts count each account row once. Family figures (Accounts → *Show Family Roll-Up*, the Parent page's *Account Family Roll-Up & Child Accounts*, the Dashboard's *Top parent account families*) are computed live from the Parent plus the children the viewer may see; ARR comes from the tenant's currency metric named like *ARR* (else its first currency metric); family health is the ARR-weighted average score mapped to the tenant's Green / Amber bands.

**Verification.** `scripts/e2e-hierarchy.mjs` copies `data/retentia.db` with the online backup API into a temporary folder, starts `next start` on port 3210 against the copy (`RETENTIA_DB_PATH`), and checks 41 behaviours in the Northstar Cloud demo tenant: creating *Bluefin Logistics - HQ* with Germany / India / China children, CSM inheritance and the exception override, cycle / self / cross-tenant rejection, roll-up maths ($1.0M family ARR, 2 Green · 1 Amber · 1 Red, ARR-weighted 71, earliest renewal China in 20 days), slicing, list badges and filters, the Dashboard widget, Parent-owner / manager / exception-CSM visibility, the CSM cascade and the import columns. The live database is only read.

```powershell
node node_modules/next/dist/bin/next build
node scripts/e2e-hierarchy.mjs
```
## Section 4: Tenant Impersonation & Live Troubleshooting Workflow

### 4.1 What impersonation is

**Inspect workspace →** lets the Super Admin see and operate a client's workspace exactly as a Company Admin would, without knowing or resetting any client password. Technically (`inspectTenantAction`) it sets `impersonate_tenant_id` on the Super Admin's own session row, writes the platform audit row `tenant.inspect.start` ("Inspecting workspace of {company}") and redirects to `/w`. From then on `getCtx()` resolves the inspected tenant as the effective tenant with Company Admin powers (`isAdmin = true`).

### 4.2 Starting an inspection

1. Open **Companies** → the client → **Inspect workspace →**.
2. An amber banner is pinned to the top of every workspace page: "🔍 Inspecting Tenant: **{company}** · all actions are recorded in the Platform Audit Log", with the button **Exit to Platform Console**. If the company is suspended the banner adds "(suspended)"; inspection still works, which is useful when investigating before re-activating.
3. The sidebar identifies you as "Platform Super Admin". **My profile** and **Sign out** are hidden while inspecting, so you cannot accidentally change a client user's profile as yourself.

![Inspecting Acme Cloud Corp straight after creation: the workspace is empty and the amber banner is shown](screenshots/admin/14-impersonation-overview.png)

### 4.3 Live troubleshooting playbook

| Client report | Where to look while inspecting | Typical fix |
|---|---|---|
| "A user can't sign in" | **Users & Access**: is the user Disabled? Platform tenant detail: is the company Suspended? **Company Audit Log**, search "auth.login": wrong password, or locked? | **Enable** the user (needs a free seat), or **Reset password** and send the one-time password. A lock after 5 wrong passwords lifts by itself after 15 minutes |
| "We can't add more users" | Subtitle "N of M seats used" | Raise **Seat limit** (or the plan tier) on the tenant detail page (exit first, or open it in the Platform Console) |
| "We're downsizing" | Accounts list, Users & Access | Tick accounts and **Reassign** them in bulk, **Transfer** a leaver's book, then **Delete user**; lower the plan if agreed |
| "A CSM can't see an account" | Account owner, unit, the CSM's reporting line and **Additional access** | Correct the owner or reporting line, or grant the unit/account |
| "A manager sees too much" | Their subtree in **Reporting hierarchy**, their grants | Fix **Reports to** or remove grants |
| "A score looks wrong" | **Accounts** → the account: base score, fired rules with points and condition, band vs flag | Explain flag escalation, or correct the rule in **Health Rules** / thresholds in **Scoring & Schedule**, then **Recalculate** |
| "The import failed for some rows" | Import result list (row numbers and reasons) | Fix owners/units/values in the file and re-import; matching is by account name, so re-importing updates instead of duplicating. Duplicate names and ambiguous dates must be resolved in the preview |
| "A renewal date is a day off" | Account page, Renewal date | Fixed in the 16 December release (dates are calendar days in India time). Re-enter the date once |
| "A field can't be edited by CSMs" | **Metric Registry**: updated by "Import / Admin" vs "CSM & Manager" | Change the metric's editable-by setting |
| "Who changed this?" | **Company Audit Log** and the account's own log | Read actor, time and before → after details |
| "We have no alerts" | **Health Rules**: do rules show **& alert**? **Alerts** status filter *All statuses* | Tick *Raise an alert* on the rules that should alert. Alerts are created at the next scoring or on the company's first visit of the day; **Recalculate All Scores** creates them at once |
| "An alert keeps coming back" | **Alerts** → *All statuses*; the account's *Alerts → History*; audit search `alert.` | The rule fires again after each resolution. Fix the cause, change the rule, or suppress with an end date |
| "A score-drop alert is wrong" | Account page → *Score history* and the *Trend alert* line | The drop is measured from the highest score in the last N days, including the score just before the window. Adjust X / N on the rule if it is too sensitive |
| "An alert vanished" | **Alerts** → *All statuses* | It was auto-resolved (*Cleared automatically*, with the reason in the notes) because the rule stopped firing, was deactivated or deleted, or *Raise an alert* was turned off |

**Worked example (Acme Cloud Corp).** After the import Rachel asks why Lumen Edu Group is Red with a score of 70. While inspecting, open **Accounts** → **Lumen Edu Group**: Days to Renewal is 70 (≤ 90) and Adoption is 44% (< 50), so "Renewal at risk: renewal inside 90 days with weak adoption or negative sentiment" fired: −30 points and a Red flag. The score (100 − 30 = 70) sits in the Green band, but the Red flag escalates the status. No change is needed; the explanation is shown on the account page for the client.

**Rules while inspecting**

- Every action you take is written to the client's **Company Audit Log** with your e-mail and the "Super Admin (inspecting)" badge (`via_impersonation = 1`) and also appears in the **Platform Audit Log**.
- The safeguard that stops a Company Admin from removing their own admin flag does not apply to you while inspecting; take care when editing Company Admin users.
- Prefer reading and explaining over changing data. Agree data changes with the client and note the reason in the account note field where available.
- Your 10-minute idle timeout still applies. If the session expires, the inspection ends with it and you must sign in and start again.

### 4.4 Exiting back to the Platform Console

Click **Exit to Platform Console** in the banner. `exitImpersonationAction` writes the platform audit row `tenant.inspect.exit` ("Exited workspace of {company}"), clears `impersonate_tenant_id` on your session and redirects to `/platform`. If the session has already ended the action simply redirects (and the normal sign-in flow applies).

![Back in the Platform Console after exiting: Acme now shows 6 accounts and 6 / 20 seats](screenshots/admin/23-exit-to-platform.png)

Always exit explicitly when you are done. Leaving a tab open in inspection mode keeps you acting as the client's admin until the idle timeout.

---

## Section 5: Audit Logging, Platform Settings, Backups, Incident Recovery & Data Retention

### 5.1 Audit logging

`lib/audit.ts` writes one row per action to `audit_log`. There are two scopes:

| Scope | Written by | Visible in |
|---|---|---|
| `platform` | Platform Console actions, inspection start/exit, Super Admin password change | **Platform Audit Log** |
| `company` | Actions inside a workspace | **Company Audit Log** of that tenant; when `via_impersonation = 1` also the **Platform Audit Log** |

**Platform Audit Log** (`/platform/audit`) shows every platform-scope row plus every company-scope row made while inspecting, newest first, latest 500. Filter with the company dropdown ("All companies" or one company) and the free-text box "Search action or details" (matches the action name or the details). Filters apply on their own: a dropdown at once, the search box after a short pause or on Enter; **Clear** appears while a filter is set. Columns: **When**, **Actor** (with the amber "Super Admin (inspecting)" badge where applicable), **Company** ("Platform" for platform-wide rows), **Action**, **Details** (JSON details are flattened into "key: value" pairs).

![Platform Audit Log after the Acme onboarding](screenshots/admin/24-platform-audit-log.png)

![Filtered to Acme Cloud Corp with "tenant." to show the lifecycle: create, update, inspect start and exit](screenshots/admin/25-platform-audit-filtered.png)

![Searching "tenant.purge": the entry that survives a company's deletion, with who, when, row counts and the archive folder](screenshots/admin/39-platform-audit-purge.png)

The client sees its own side of the same story in **Company Audit Log** (`/w/admin/audit`):

![Company Audit Log for Acme, viewed while inspecting: the Super Admin's actions carry the inspection badge](screenshots/admin/22-impersonation-company-audit.png)

**Acme Cloud Corp audit trail produced by this walkthrough**

| # | Scope | Action | Count | Details recorded |
|---|---|---|---|---|
| 1 | platform | `tenant.create` | 1 | name, plan Growth, seats 15, admin `rachel.kim@acmecloud.demo` |
| 2 | platform | `tenant.update` | 1 | from seats 15 to seats 20 |
| 3 | platform | `company_admin.create` | 1 | `daniel.ortiz@acmecloud.demo` |
| 4 | platform | `tenant.inspect.start` | 1 | "Inspecting workspace of Acme Cloud Corp" |
| 5 | company (inspecting) | `role.create` | 1 | names: Executive / CXO, VP of Customer Success, CSM |
| 6 | company (inspecting) | `bu.create` | 1 | names: Enterprise, Mid-Market |
| 7 | company (inspecting) | `user.create` | 4 | e-mail and name of each user |
| 8 | company (inspecting) | `account.import` | 6 | per account: "Created via import" and each metric "— → value" |
| 9 | company (inspecting) | `import.complete` | 1 | file, rows 6, created 6, updated 0, unchanged 0, errors 0 |
| 10 | platform | `tenant.inspect.exit` | 1 | "Exited workspace of Acme Cloud Corp" |

**Audit action catalogue**

| Area | Actions |
|---|---|
| Sign-in | `auth.login.success`, `auth.login.failure` (with reason), `auth.login.locked`, `auth.mfa.enrolled`, `auth.mfa.success`, `auth.mfa.failure`, `user.password.set_first`, `auth.recovery.unlock` / `.password` / `.authenticator` / `.all` |
| Companies | `tenant.create`, `tenant.update`, `tenant.suspend`, `tenant.activate`, `tenant.purge.manual`, `tenant.purge.retention`, `tenant.purge.failed` |
| Company Admins (platform) | `company_admin.create`, `company_admin.assign`, `company_admin.revoke`, `company_admin.reset_password`, `company_admin.update`, `user.enable`, `user.disable`, `user.unlock` |
| Inspection | `tenant.inspect.start`, `tenant.inspect.exit` |
| Platform | `platform.settings.update`, `user.password.change` |
| Organisation (company) | `role.create`, `role.rename`, `role.delete`, `bu.create`, `bu.rename`, `bu.delete` |
| Users (company) | `user.create`, `user.update` (field-by-field before → after), `user.access_grants.set`, `user.enable`, `user.disable`, `user.reset_password`, `user.unlock`, `user.offboard_transfer`, `user.delete`, `user.password.change`, `user.profile.update`, `user.avatar.*` |
| Accounts & data | `account.create`, `account.update` (bulk moves read "… (bulk reassignment)"), `account.metric.update`, `account.delete`, `account.import`, `import.complete`, `scores.recalculate_all` |
| Configuration | `metric.create`, `metric.update`, `metric.delete`, `rule.save` (details include `kind`, `drop_points`, `recommendation`, `raise_alert`), `rule.delete`, `rule.activate`, `rule.deactivate`, `settings.update` |
| Alerts | By people: `alert.acknowledge`, `alert.resolve` (type and notes), `alert.suppress` (reason, notes, until), `alert.reopen`. By Retentia (actor `system`): `alert.open`, `alert.reopen` (a suppression ended and the rule still fires), `alert.auto_resolve` (with the reason) |

The screens show the latest 500 rows. For older history query the database directly (read-only), for example:

```powershell
node -e 'const D=require(`better-sqlite3`);const d=new D(`data/retentia.db`,{readonly:true});console.table(d.prepare(`SELECT created_at,actor_email,action,details FROM audit_log WHERE scope=? ORDER BY id DESC LIMIT 50`).all(`platform`))'
```

Timestamps are stored in UTC (`datetime('now')`) and shown in India time (IST).

When a user is deleted their e-mail address is removed from the audit trail too: their entries then read "deleted user ({name})".

### 5.2 Platform Settings

`/platform/settings` has two cards.

**Brand & Super Admin identity**

| Field label | Form field | Validation |
|---|---|---|
| **Platform brand name** | `brand_name` | Required |
| **Platform domain** | `brand_domain` | Required, stored lower-case |
| **Super Admin name** | `name` | Optional (blank keeps the current name) |
| **Super Admin login email** | `email` | Must be a valid e-mail and not belong to another user |

Click **Save settings**. Messages: "Platform settings saved.", "Brand name and domain are required.", "Super Admin email is invalid.", "That email belongs to another user." Audit: `platform.settings.update` with before/after values. The brand name appears on the sign-in page and next to the logo in both sidebars (the R-and-pulse logo itself is fixed artwork and does not change with the name); the domain appears under the Platform Console title.

⚠️ Changing **Super Admin login email** changes the address you sign in with from the next sign-in. Record it before saving.

**Change password.** Enter **Current password** and **New password** (with the live policy checklist), then **Update password**. Messages: "Password updated.", "Current password is incorrect.", or the policy message. Audit: `user.password.change`.

![Platform Settings](screenshots/admin/26-platform-settings.png)

![The new-password field enforces the same policy: "newpass1" is missing an uppercase letter and a special character](screenshots/admin/27-platform-settings-password-policy.png)

**First-day hardening:** sign in with the one-time password, choose your own password and set up your authenticator app (both required), write the setup key down somewhere safe, optionally move the login to a named address, and set the brand name and domain.

### 5.3 Backups and restore

The whole platform state is one SQLite database in WAL mode: `data/retentia.db` plus `data/retentia.db-wal` and `data/retentia.db-shm` while the app is running (or the path in `RETENTIA_DB_PATH`), and the uploaded profile photos in `data/uploads/` beside it. Copying only `retentia.db` while the server runs can miss recent writes still held in the `-wal` file, so use the scripts below.

**Take a backup (server can stay up).**

```powershell
npm run db:backup
```

`scripts/backup.mjs` uses SQLite's online backup, so the copy is consistent even during an import. Each run writes `data/backups/backup-<India time>/` with:

| File | Content |
|---|---|
| `retentia.db` | Consistent copy of the database, checked with `PRAGMA integrity_check` before it is called a backup |
| `uploads/` | Copy of the uploaded files (profile photos) |
| `manifest.json` | Row counts per table, SHA-256 of every file, and the git commit the backup was taken at |

It keeps the newest 30 backups (older ones are deleted) and writes an `OK` or `FAILED` line to `data/backups/backup.log`; the exit code is non-zero on failure, so a scheduler can alert on it.

**Keep a copy off this machine.** A backup on the same disk does not survive a disk failure or theft. Set `RETENTIA_BACKUP_COPY_TO` to a OneDrive / Google Drive synced folder or a network share and every backup is copied there too.

**Prove the backup restores.**

```powershell
npm run db:restore-test
```

`scripts/restore-test.mjs` restores the newest backup (or a folder you name) into a temporary folder and checks checksums, integrity, foreign keys and row counts, without touching the live data. It exits 1 if the backup is damaged.

**Restore.**

1. Stop the server.
2. Dry run first: `node scripts/restore.mjs data/backups/<folder>` shows what would happen.
3. Restore: `node scripts/restore.mjs data/backups/<folder> --yes`. It tests the backup first, keeps the current database as `data/pre-restore-<time>.db`, then restores the database and the uploads.
4. Start the server and sign in. All sessions in the backup are older than 10 minutes, so everyone signs in again.
5. Check **Companies**, a sample tenant and the **Platform Audit Log**.

**Schedule.** Back up before every onboarding batch, before upgrades and before any bulk import, offboarding or deletion; daily otherwise. On Windows a daily task can run the backup and the restore test together, for example:

```powershell
schtasks /Create /SC DAILY /ST 02:00 /TN "Retentia backup" /TR "cmd /c cd /d <app folder> && node scripts/backup.mjs && node scripts/restore-test.mjs"
```

Backups contain bcrypt password hashes and customer data: store them encrypted, with the same care as the live system.

⚠️ `npm run db:reset` deletes the database and creates an empty one with only the Super Admin. Never run it on a live system. `scripts/seed-demo.mjs` deletes and recreates the demo tenants "Northstar Cloud" and "Helix Robotics" and signs the Super Admin out.

### 5.4 Incident recovery checklist

| Incident | Immediate action | Recovery | Verify |
|---|---|---|---|
| **Client user locked out** | Check user status, company status, and `auth.login.*` entries in the Company Audit Log | If locked after wrong passwords (amber *Locked until* badge), select **Unlock** on the company page or have the Company Admin select **Unlock sign-in**; otherwise the Company Admin (or you, inspecting) clicks **Enable** or **Reset password** | User signs in; `auth.login.success` in the log |
| **Client's only Company Admin left or forgot password** | Open the tenant detail page | **Reset password** for the admin, or **Create admin** / **Assign as Company Admin** for a replacement; **Disable** the leaver | New admin signs in; `company_admin.*` rows |
| **Company Admin's e-mail changed** (new domain, typo) | Tenant detail → **Edit** beside the name | Change **Sign-in email**; they sign in with the new e-mail and the same password | `company_admin.update` |
| **Suspected compromised client account** | **Disable** the user (sessions are deleted at once) or **Suspend company** for a tenant-wide incident | Reset passwords, review **Company Audit Log**, re-enable | Audit shows no further actions from the account |
| **Many failed sign-ins from one address** | Platform / Company Audit Log, search "auth.login" | The IP is blocked for 15 minutes automatically; if it continues, block it at the firewall or proxy | `auth.login.locked` entries stop |
| **Company suspended by mistake** | Tenant detail → **Activate company** (this also stops the delete-after clock) | Users sign in again (their old sessions were deleted) | `tenant.activate` |
| **Company deleted by mistake** | Stop the server | The verified backup taken just before is in `data/archives/<company>-<time>/backup-…/`: restore it with `node scripts/restore.mjs <that folder> --yes` (this restores the whole database to that moment) | The company is back; check later changes by other companies |
| **Seat limit blocks onboarding** | Tenant detail → raise **Seat limit** or the plan tier | Retry adding the user | `tenant.update` with from/to seats |
| **Super Admin password forgotten, locked out, or phone lost** | Use the recovery tool on the server (Section 5.7) | Sign in with the one-time password and/or set up the authenticator again | `auth.recovery.*` in the Platform Audit Log |
| **Super Admin account suspected compromised** | Stop the server; take a backup for forensics | Run the recovery tool with option 4 (new password and new authenticator), start the server, review the **Platform Audit Log** for unexpected `tenant.*`, `company_admin.*` and inspection rows | No unexplained rows after the reset |
| **Accidental data change (account deleted, bad import)** | Stop further edits; find the rows in the **Company Audit Log** | Re-import corrected data, or restore the last good backup (5.3). Account deletion is permanent in the app | Account counts and scores match the client's records |
| **Database corruption or disk failure** | Stop the server; copy the damaged files aside | Restore the most recent backup that passes `npm run db:restore-test` | Sign-in works; spot-check a tenant |
| **Users repeatedly see "Your session has expired…"** | Confirm they are idle for 10 minutes; check the server clock | Explain the 10-minute policy; for long form work, navigate between pages | Banner appears only after real inactivity |

### 5.5 Company data retention and deletion

Retentia deletes a client's data only in two ways, and both take a verified backup first.

**1. Automatically, after the agreed period of suspension.** Each company has **Delete data after suspended for (days)** (`retention_days`), set at onboarding and editable on the company page, as agreed in the client's contract. Blank means keep until you delete it by hand.

- Suspending a company records the date (`suspended_at`); reactivating clears it.
- The directory shows "Data deleted {date}" under a suspended company's status, and the company page says "Suspended {date}. All its data will be deleted on {date} (N days), after an automatic backup."
- The server checks every hour (`instrumentation.ts`) and deletes every suspended company whose period has passed. If the backup fails, nothing is deleted and `tenant.purge.failed` is written to the Platform Audit Log.

![A suspended company with a 30-day period: the status line shows the deletion date](screenshots/admin/36-tenant-suspended-deletion-date.png)

**2. Immediately, by the Super Admin (override).** At the bottom of the company page, **Delete company and all its data now** deletes the company without waiting for the period: type the company name exactly to confirm ("Type the company name exactly (…) to confirm.") and click **Back up and delete now**. Use it when a client asks for immediate deletion under their agreement.

![The delete-now card: the name must be typed exactly](screenshots/admin/37-delete-company-now.png)

![After deletion: the Companies page confirms it and points to the backup](screenshots/admin/38-company-deleted.png)

**What every deletion does** (`lib/retention.ts`):

1. Records what is about to be deleted: row counts per table, the list of users (name, e-mail, status) and account names.
2. Takes a verified backup of the whole database and uploads with `scripts/backup.mjs` into `data/archives/<company>-<time>/`, and writes `deleted-data.json` beside it (company, time, who, why, row counts, users, accounts): the basis for a data-destruction certificate. **No backup, no deletion.**
3. Deletes the company and everything in it in one transaction: users, sessions, roles, units, accounts, metrics, values, rules, history, grants and its company audit log. Any Super Admin inspecting it is moved out.
4. Removes the users' uploaded photos.
5. Writes one Platform Audit Log entry that is not tied to the company, so it survives: `tenant.purge.manual` (with the Super Admin's e-mail) or `tenant.purge.retention` (actor "system (retention schedule)"), with the company name, user and account counts, row counts and the archive folder.

⚠️ The archive is a full copy of the database at that moment and contains the deleted company's data. Keep the `data/archives/` folder as protected as the backups, and delete an archive when your agreement with the client says its data must be destroyed completely.

Set `RETENTIA_RETENTION_SCHEDULE=off` to switch the hourly check off (for example on a test copy), or `RETENTIA_RETENTION_INTERVAL_MS` to change how often it runs.

### 5.6 Environment reference

| Variable | Effect |
|---|---|
| `RETENTIA_DB_PATH` | Path of the SQLite file (default `data/retentia.db`); uploads, backups and archives go beside it |
| `SUPERADMIN_PASSWORD` | Password used when the Super Admin is first seeded (no default: a one-time password is generated and printed if unset; it must be changed at first sign-in) |
| `NODE_ENV=production` | Set by `npm start`; adds the `Secure` attribute to session cookies |
| `RETENTIA_HTTPS=1` | Adds `upgrade-insecure-requests` to the Content-Security-Policy; set it when the site is served over HTTPS |
| `RETENTIA_BACKUP_DIR` | Where `scripts/backup.mjs` writes backups (default `data/backups`) |
| `RETENTIA_BACKUP_KEEP` | How many backup folders to keep (default 30) |
| `RETENTIA_BACKUP_COPY_TO` | Optional second, off-machine location for every backup (also used for the backup before a deletion) |
| `RETENTIA_RETENTION_SCHEDULE=off` | Switches off the hourly data-retention check |
| `RETENTIA_RETENTION_INTERVAL_MS` | How often the retention check runs (default one hour, minimum 10 seconds) |

"Today" and displayed times use India time (`APP_TIME_ZONE = "Asia/Kolkata"` in `lib/dates.ts`) wherever the server runs.

### 5.7 Super Admin recovery (locked out, forgotten password, lost phone)

These fixes cannot be done from the website. They need someone at the computer that runs Retentia. The plain-language guide is `docs/Super-Admin-Recovery-Guide.md`; the short version:

1. On the server, open the `retentia\scripts` folder and double-click **Recover-Super-Admin.cmd**.
2. Choose the problem:

| Option | Use when | What it does |
|---|---|---|
| 1 | "Too many failed sign-in attempts" | Unlocks the e-mail (and any IP block); sign in with the normal password |
| 2 | Password forgotten | Shows a new **one-time password** once; Retentia asks for a new password at the next sign-in |
| 3 | Phone or authenticator lost | Removes the old authenticator; the next sign-in shows a new setup key |
| 4 | Both | Options 2 and 3 together |

3. Every option signs the Super Admin out on all devices and writes `auth.recovery.<mode>` to the Platform Audit Log. The one-time password is never written to a file.

For IT: `node scripts/recover-superadmin.mjs <unlock|password|authenticator|all> [email]` does the same from a terminal (give the e-mail if there is more than one Super Admin) and works while the app runs. The older `node scripts/reset-superadmin-mfa.mjs` still works and equals `authenticator`. Do not use `SUPERADMIN_PASSWORD` with `npm run db:init` for recovery: it only seeds a Super Admin when none exists.

---

## Section 6: Giving testers online access (Cloudflare quick tunnel)

For user testing, a separate **tester copy** of Retentia can be reached from the internet at no cost while the PC stays on. It is for testing with demo data only, never for real client data.

| Part | Where | Notes |
|---|---|---|
| Tester copy of the app | `cs-health-platform\retentia-tester` | A separate checkout of the same code with its own production build and its own database (`retentia-tester\data\retentia.db`, seeded with the Northstar Cloud demo tenant). Your own app on port 3000 and its database are not touched |
| Tester server | port 3100 | `next start -p 3100` with `RETENTIA_DB_PATH` pointing at the tester database |
| Public link | Cloudflare quick tunnel (`cloudflared`) | No Cloudflare account needed. The `https://….trycloudflare.com` link changes every time the tunnel starts; it is printed and saved to `retentia-tester\data\tunnel-url.txt` |
| Tester sign-ins | `retentia-tester\data\` (a private file) | One-time passwords for the tester accounts. Share each privately with the tester; never post them in a chat or a document |

**Start** (from PowerShell on the PC):

```powershell
powershell -ExecutionPolicy Bypass -File "C:\Users\NAGENDRA PRASAD\cs-health-platform\start-retentia-tester.ps1"
```

It starts the tester app on port 3100 (unless it is already running), opens the tunnel and prints the public link. Send that link to the testers.

**Stop:**

```powershell
powershell -ExecutionPolicy Bypass -File "C:\Users\NAGENDRA PRASAD\cs-health-platform\stop-retentia-tester.ps1"
```

It closes the tunnel and the tester app; port 3000 is left alone. The tester copy is not started automatically when the PC restarts.

**Update the tester copy with new code:** pull the latest code into `retentia-tester` (`git pull`), rebuild (`node node_modules/next/dist/bin/next build`), then stop and start it again.

**Good practice while the link is live**

- Keep the PC on and awake; the link stops working when the PC sleeps or the tunnel stops.
- Only demo data (`.demo` e-mail addresses) belongs in the tester copy.
- Everything else in this manual still applies: one-time passwords, lockout, the 10-minute timeout and the security headers. The lockout counts each tester by the address the tunnel forwards.
- Stop the tunnel when testing ends; a new start gives a new link, so old links stop working.

---

## Appendix A: Reproducing the screenshots and the sample data

The screenshots were produced by a scripted Playwright walkthrough against the running app, so they can be regenerated after any UI change:

```powershell
node docs/samples/make-acme-sample.mjs
node docs/tools/capture-admin-screenshots.mjs
```

The capture script creates the demo tenant **Acme Cloud Corp** (users `@acmecloud.demo`), hides the Next.js development indicator and redacts any e-mail address that is not demo data. Take a backup first. To remove the demo tenant afterwards:

```powershell
node docs/tools/remove-acme-demo.mjs
```

The Customer User Guide's screenshots for the Dashboard, Amber status, business-unit hierarchy, country fields and profile photos come from a second script. Run it against a **copy** of the database on a separate port so no demo changes reach the live data:

```powershell
Copy-Item data\retentia.db data\backups\capture-scratch.db
$env:RETENTIA_DB_PATH = "data\backups\capture-scratch.db"
node node_modules/next/dist/bin/next start -p 3100
```

Then, in a second terminal:

```powershell
$env:BASE_URL = "http://localhost:3100"; node docs/tools/capture-gtm-screenshots.mjs
```

It signs in to the Northstar Cloud demo tenant, builds a small internal unit hierarchy, sets a profile photo and saves `docs/samples/northstar-dashboard-export.pdf`. Stop the server and delete `capture-scratch.db` (and its `data\backups\uploads` folder) afterwards.

The screenshots of customer Parent / Child account hierarchies (`docs/screenshots/workspace/40-…` to `50-…`) are captured by `scripts/e2e-hierarchy.mjs` while it runs its checks on a temporary copy of the database (section 3.4); set `SHOTS=0` to skip them.

The PDF and Word editions of this manual are built from this Markdown file with `docs/tools/build-manual.mjs` (see the header of that script).

The screenshots of the 16 December release (`docs/screenshots/admin/30-…` to `39-…` and `docs/screenshots/workspace/51-…` to `60-…`) come from one script that makes its own scratch copy of the database, runs a production server on port 3400 against it and deletes the copy afterwards; the live database is only read:

```powershell
node node_modules/next/dist/bin/next build
node docs/tools/capture-release-20261216.mjs
```

In the copy it removes companies that are not demo data, sets a random password that is never printed for the demo users it signs in as, and clears the Super Admin's authenticator so the set-up page can be captured (the key is blurred). Screenshots taken before 16 December still show the older forms in places (for example the onboarding form without plan ranges and the separate **Filter** buttons); the text of this manual describes the current behaviour.

## Appendix B: Change log since the 14 December edition

Every change below is a separate commit in the Retentia git repository (16–17 December 2026) with its own automated test in `tests/security`. The *Retentia Technical Blueprint* has the full commit-by-commit log.

| Commit | Change | Where in this manual |
|---|---|---|
| `4209354` | No published or built-in passwords; every handed-over password is one-time and must be replaced at first sign-in; accounts on published passwords rotated | 1.2, 1.3, 2.3, 2.8 |
| `f8c33c1` | Sign-in lockout (5 per e-mail, 20 per IP, 15 minutes) and sign-in audit | 1.2, 5.1, 5.4 |
| `5628a8f` | Super Admin authenticator-app (TOTP) sign-in | 1.2, 2.2, 5.2 |
| `92c4f6f` | Browser security headers on every response | 1.1, 1.2 |
| `7ed35e3` | Spreadsheet formula-injection guard in names and CSV exports | 1.2 |
| `b5c889e` | Length limits on all text input; safe Excel exports | 1.2 |
| `857ca29` | Renewal dates are calendar days in India time; Days to Renewal counts down daily; date-order choice on import | 1.2, 2.7 |
| `cf035bf` | Duplicate rows in an import are shown and chosen, never merged | 2.7 |
| `711ff8f` | Number fields: ranges and strict parsing; whole rows validated before writing | 1.2, 2.7 |
| `29dca5a` | Imports and rescoring run in slices so other companies are not frozen | 1.2 |
| `00bc8ff` | Backup with off-site copy and rotation, restore test and restore scripts | 5.3 |
| `ed70dc9` | Red * on every required field | 2.3 (screenshots) |
| `133a885` | Filters apply on their own, with a Clear button | 5.1 |
| `4ad24e1` | Super Admin recovery tool and plain-language guide | 5.7 |
| `c7954cf` | Super Admin edits a Company Admin's name and sign-in e-mail | 2.5 |
| `bc89192` | Per-company retention after suspension, backup before deletion, delete now | 2.3, 2.4, 5.5 |
| `3f72ea7` | Plan tiers set the seat range; downgrades allowed | 2.3, 2.4 |
| `2f3d0e6` | Transfer never deletes; Delete user after hand-over, with a reason | 2.6, 3.2 |
| `38afe6c` | Tick several accounts and reassign them to one owner | 3.2, 4.3 |
| `18dc276` | A password reset by an admin lifts the sign-in lock at once | 1.2 |
| `7c995b3` | Clearer lock message; *Locked until* badges and Unlock buttons for Company Admin and Super Admin | 1.2, 5.1, 5.4 |
| `57b3a40` | Profile-photo route committed (`.gitignore` had hidden it from GitHub and the tester copy) | Section 6 |
| `54af00f` | Days to Renewal has one source per account: automatic and read-only while a Renewal date is set | 2.7 |
| `ededba4` | Recommended action per health rule (rules, account page, Digest, exports) | 2.3 |
| `2e20abf` | Metric categories; *Drivers by category* on the account page and *Health drivers by category* on the Dashboard | 1.1, 2.3 |
| `40dd2b9` | Alert workflow: Alerts page and badge, acknowledge / resolve / suppress / reopen, auto-resolve, Dashboard tile, Digest section and export sheet | 1.1, 4.3, 5.1 |
| `4b66c41` | Score-drop (trend) rules and alerts; daily rescore so time-based alerts stay current | 1.1, 2.3, 4.3 |
| (outside the app) | Tester copy on port 3100 with a Cloudflare quick tunnel | Section 6 |
