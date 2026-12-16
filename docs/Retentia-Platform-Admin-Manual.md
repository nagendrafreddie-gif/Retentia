# Retentia Platform Administration & Tenant Onboarding Manual

> **Audience:** Retentia platform owners (Platform Super Admin, `superadmin@platform.io`)
> **Product build:** Retentia 0.1.0 · Next.js 16 · SQLite (`better-sqlite3`) · runs locally
> **Edition:** 14 December 2026 (adds customer Parent / Child account hierarchies; earlier today: the Dashboard, Amber status naming, internal business-unit hierarchies, country fields and profile photos)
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
| Password policy | ≥ 8 characters, ≥ 1 uppercase letter, ≥ 1 number, ≥ 1 special character |

---

## Section 1: Platform Architecture, Security Model, Password Policy & 10-Minute Idle Timeout

### 1.1 Architecture at a glance

Retentia is a single Next.js 16 (App Router) application with React 19 server components, Tailwind CSS 4 and an embedded SQLite database accessed through `better-sqlite3`. There are no external services: no cloud database, e-mail, Slack or webhooks. Excel/CSV files are parsed in the browser with SheetJS (`@e965/xlsx`) and only the parsed rows are sent to the server.

| Layer | Where it lives | What it does |
|---|---|---|
| Request gate | `proxy.ts` (Next.js 16 renamed `middleware.ts` to `proxy.ts`) | Redirects requests without a session cookie to `/login` or `/session-expired`; slides the 10-minute cookie on every page request |
| Session & identity | `lib/auth.ts`, `lib/session-config.ts` | Creates, validates and destroys sessions; resolves the effective tenant (own tenant or the one being inspected); `requireSuper()`, `requireTenant()`, `requireTenantAdmin()` guards |
| Platform Console UI | `app/platform/*` | Companies, tenant detail, Platform Audit Log, Platform Settings |
| Client workspace UI | `app/w/*` | Overview, Dashboard, Accounts, Digest & Action Report, My profile, Company Admin pages; a header bar with the user's name, designation, country badge and avatar on every page |
| Server actions | `app/actions/platform.ts`, `auth.ts`, `org.ts`, `accounts.ts`, `import.ts`, `config.ts`, `profile.ts` | Every write; each one re-checks authorization on the server |
| Data scoping | `lib/scope.ts`, `lib/bu.ts` | Recursive-CTE visibility: own book + reporting subtree + granted internal business units (including all their sub-units) / accounts + every Child of a customer Parent account owned within the subtree, always constrained by `tenant_id` |
| Customer account hierarchy | `lib/hierarchy.ts`, `lib/hierarchy-shared.ts` | Parent / Child links on `accounts` (`parent_account_id`, `child_dimension_type`, `child_segment_label`): same-tenant, two-level and cycle checks (`assertValidParent`), ARR metric lookup and the family roll-up maths (`familyStats`) |
| Scoring | `lib/scoring.ts`, `lib/status.ts` | `score = clamp(base + Σ points of fired rules, 0, max(100, base))`, then Green/Amber/Red bands and rule flags. The stored status enum stays `green`/`yellow`/`red`; `lib/status.ts` displays `yellow` as **Amber** |
| Reference data | `lib/countries.ts` | Static ISO-3166 country list (no network calls) used by user and business-unit country fields |
| Audit | `lib/audit.ts` | Writes `audit_log` rows with `scope` `platform` or `company` and the `via_impersonation` flag |
| Database | `lib/db.ts`, `lib/schema.sql` | Opens `data/retentia.db` in WAL mode with foreign keys on, applies the schema and additive migrations, seeds the Super Admin if none exists |

#### Route map

| Route | Who can open it | Purpose |
|---|---|---|
| `/login` | Anyone | Sign-in form; shows the expiry banner when `?reason=session_expired` |
| `/session-expired` | Anyone | Clears the server-side session and both cookies, then redirects (HTTP 303) to `/login?reason=session_expired` |
| `/` | Signed-in users | Sends a Super Admin to `/platform`, everyone else (and an inspecting Super Admin) to `/w` |
| `/platform` | Super Admin | **Companies**: onboarding form and tenant directory |
| `/platform/tenants/[id]` | Super Admin | Tenant detail: profile & plan, Company Admins, **Inspect workspace →**, suspend/activate |
| `/platform/audit` | Super Admin | **Platform Audit Log** with company filter and text search |
| `/platform/settings` | Super Admin | **Platform Settings**: brand, domain, Super Admin identity, password |
| `/w`, `/w/dashboard`, `/w/accounts`, `/w/digest`, `/w/profile` | Tenant users, inspecting Super Admin | Overview, Dashboard (charts + **Export to PDF**), Accounts (accepts `status`, `renewal`, `bu`, `owner` query parameters), Digest & Action Report, My profile; all scoped to each user's visibility |
| `/uploads/avatars/[file]` | Signed-in users of the same company (or the photo's owner) | Serves uploaded profile photos from `data/uploads/avatars/`; `401` without a session, `404` for another company's photo |
| `/w/admin/*` | Company Admins, inspecting Super Admin | Import, Users & Access, Roles & Business Units, Metric Registry, Health Rules, Scoring & Schedule, Company Audit Log |
| `/api/accounts/export`, `/api/digest/export`, `/api/template` | Signed-in tenant context (template: admins only) | `.xlsx` / `.csv` downloads; return `401 Unauthorized` without a valid session |

#### Data model (SQLite)

| Table | Key columns | Notes |
|---|---|---|
| `platform_settings` | `brand_name` (default `Retentia`), `brand_domain` (default `platform.io`) | Single row, `id = 1` |
| `tenants` | `name`, `slug` (unique), `status` (`active`/`suspended`), `plan_tier`, `seat_limit`, `report_schedule`, `base_score`, `green_min`, `yellow_min` (the Amber threshold), `renewal_window_days`, `stale_days` | One row per client company |
| `users` | `tenant_id`, `email` (unique, case-insensitive), `password_hash`, `is_super_admin`, `is_company_admin`, `role_id`, `bu_id`, `reports_to`, `status` (`active`/`disabled`), `designation`, `joining_date`, `date_of_birth`, `gender`, `country`, `avatar_url` | The Super Admin has `tenant_id = NULL` and `is_super_admin = 1`. `avatar_url` is a preset (`/avatars/preset-male-1.svg` …) or an upload (`/uploads/avatars/u<id>-<random>.png`) |
| `sessions` | `token`, `user_id`, `impersonate_tenant_id`, `expires_at`, `last_activity` | Impersonation state lives on the session row |
| `roles` | `tenant_id`, `name` | Tenant-defined labels |
| `business_units` | `tenant_id`, `name`, `parent_bu_id` (→ `business_units.id`, `ON DELETE SET NULL`), `country`, `industry_sector` | Tenant-defined, nestable to any depth; the app refuses a parent that would create a loop |
| `accounts`, `metrics`, `metric_values`, `rules`, `score_history` | all carry `tenant_id` | Customer data, metric registry, rule engine and score history. `accounts.status` and `rules.flag` keep the values `green` / `yellow` / `red` (shown as Green / Amber / Red) |
| `user_bu_grants`, `user_account_grants` | `tenant_id`, `user_id`, `bu_id` / `account_id` | Extra cross-scope access |
| `audit_log` | `scope`, `tenant_id`, `account_id`, `actor_email`, `via_impersonation`, `action`, `details`, `created_at` | Append-only from the application's point of view |

Deleting a tenant row cascades (`ON DELETE CASCADE`) to its users, roles, business units, accounts, metrics, values, rules, history, grants and audit rows. The application has no "delete company" button; suspension is the supported way to switch a client off.

**Schema upgrades are additive.** On start-up `lib/db.ts` (and `npm run db:init`, via `scripts/init-db.mjs`) adds any missing column with `ALTER TABLE … ADD COLUMN` (nullable, no default), so an existing database upgrades in place with no data rewrite. The December 2026 release added the six `users` profile columns, the three `business_units` columns and the index `idx_bu_parent`. Take a backup (section 5.3) before deploying a new build anyway.

### 1.2 Security model

**Tenant isolation.** Every query against customer data includes `tenant_id`. Ids that arrive from forms (role, business unit, manager, account) are re-checked against the acting tenant before use (`ownedId()` in `app/actions/org.ts`), so a crafted request cannot reference another company's records.

**Super Admin isolation.** The Platform Super Admin lives outside every tenant (`tenant_id = NULL`). No Company Admin screen or query can list, edit, downgrade or delete it, as Platform Settings states: "The Super Admin account lives outside every company and cannot be seen, edited, downgraded or deleted by any Company Admin."

**Business-unit roll-up stays inside the tenant.** Both the Accounts filter and unit grants expand a unit to its sub-units with a recursive CTE that is bound to the acting `tenant_id` at every step, so a parent can never pull in another company's units.

**Profile photos.** Uploads are limited to 2 MB and accepted only when the file's own bytes identify it as JPG, PNG or WebP (the extension and browser-supplied type are not trusted). Files get random names, the previous upload is deleted when a user changes their picture, and `/uploads/avatars/[file]` serves a photo only to a signed-in user of the same company (or its owner) with `X-Content-Type-Options: nosniff`. Profile edits are audited as `user.profile.update`, `user.avatar.upload`, `user.avatar.update` and `user.avatar.remove`; a date-of-birth change is logged as "updated" without the date.

**Credentials.** Passwords are hashed with bcrypt (cost 10). Session tokens are 32 random bytes (64 hex characters). Temporary passwords are generated as `Tmp-` + 7 random URL-safe characters + `9!` (13 characters) and are checked against the policy before use.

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

The same generic message is used for an unknown e-mail and a wrong password, so the form does not reveal which e-mail addresses exist.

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
| **Reset password** buttons | none | n/a | Always issue a generated, compliant temporary password |

In the browser the `PasswordInput` component ticks each rule green (✓) as it is met and sets the field's native validity, so the browser refuses to submit the form until all four rules pass (an optional field may be left empty). The server repeats the check and returns the same message, so a request that bypasses the browser is still rejected.

![Policy checklist on the onboarding form: "acme2026" meets the length and number rules but is missing an uppercase letter and a special character, so the form will not submit](screenshots/admin/05-create-tenant-weak-password.png)

![A compliant password ("Acme@Onboard2026") ticks all four rules](screenshots/admin/06-create-tenant-strong-password.png)

> **Note:** the policy applies when a password is set or changed. Sign-in itself only compares the bcrypt hash, so a password set before the policy existed keeps working until it is next changed. Ask long-standing users to change their password once.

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
| Primary Company Admin | Rachel Kim, `rachel.kim@acmecloud.demo`, initial password `Acme@Onboard2026` |
| Second Company Admin | Daniel Ortiz, `daniel.ortiz@acmecloud.demo` (generated temporary password) |
| Roles | Executive / CXO, VP of Customer Success, CSM |
| Business units | Enterprise, Mid-Market |
| Users | Thomas Grant (Executive / CXO) → Elena Park (VP of Customer Success) → Marcus Webb (CSM, Enterprise) and Aisha Patel (CSM, Mid-Market) |
| Initial data | `docs/samples/acme-cloud-corp-accounts.xlsx`: 6 accounts with the six starter metrics |

### 2.1 Before you start

1. Confirm the client's legal company name, plan tier and number of licensed seats.
2. Collect the name and work e-mail of the person who will be the client's **Company Admin**. E-mail addresses are unique across the whole platform, so the same address cannot be used in two companies.
3. Decide how the first password will be delivered. Either type a compliant initial password and share it through a separate secure channel, or leave the field blank and copy the generated temporary password from the success message (it is shown once and never stored in clear text).
4. Take a database backup (Section 5.3) if this is the first onboarding after an upgrade.

### 2.2 Sign in to the Platform Console

1. Open `/login`, enter `superadmin@platform.io` and the Super Admin password, and click **Sign in**.
2. You land on **Companies** (`/platform`). The left navigation shows **Companies**, **Platform Audit Log** and **Platform Settings**, the brand name and "Platform Console · platform.io", and your name and e-mail with **Sign out**.

![Platform Console, Companies: the onboarding form and the tenant directory](screenshots/admin/04-platform-overview.png)

The tenant directory lists every company, newest first:

| Column | Meaning |
|---|---|
| **Company** | Name (links to the tenant detail page) and slug |
| **Status** | **Active** or **Suspended** |
| **Plan** | Plan tier text |
| **Seats** | Active users / seat limit; shown in red when the limit is reached |
| **Accounts** | Number of customer accounts in the tenant |
| **Company Admins** | E-mail addresses of all users with the Company Admin flag |
| **Created** | Creation date and time |

### 2.3 Create the client tenant

In the **Onboard a new company** card:

| Field label | Form field | Rules |
|---|---|---|
| **Company name** | `name` | Required: "Company name is required." |
| **Plan tier** | `plan_tier` | **Starter**, **Growth** or **Enterprise** (default Starter) |
| **Seat limit** | `seat_limit` | Whole number ≥ 1 (default 10); invalid input falls back to 10 |
| **Company Admin name** | `admin_name` | Required |
| **Company Admin email** | `admin_email` | Must look like an e-mail address and be unused: "A valid Company Admin name and email are required." / "That email is already in use." |
| **Initial password (blank = generate)** | `admin_password` | Optional; if given it must meet the password policy |

1. Enter **Company name** `Acme Cloud Corp`, choose **Plan tier** `Growth`, set **Seat limit** to `15`.
2. Enter **Company Admin name** `Rachel Kim` and **Company Admin email** `rachel.kim@acmecloud.demo`.
3. Type an initial password and watch the checklist. With `acme2026` two rules stay grey and the browser will not submit (see Section 1.3). Change it to `Acme@Onboard2026`; all four rules turn green.
4. Click **Create company**.

What happens on the server (`createTenantAction`), in one transaction:

1. A URL slug is generated from the name (lower-case, non-alphanumerics replaced by `-`, at most 40 characters). If the slug already exists, `-2`, `-3`, … is appended.
2. The `tenants` row is inserted with the plan and seat limit and the default scoring settings (base score 100, Green ≥ 70, Amber ≥ 40, renewal window 90 days, stale after 30 days, weekly report).
3. The **starter configuration** is applied (below).
4. The Company Admin user is created with `is_company_admin = 1`. This user occupies one seat.
5. An audit row `tenant.create` is written with the name, plan, seats and admin e-mail.

The success message reads "Created Acme Cloud Corp. Company Admin: rachel.kim@acmecloud.demo". When the password field was left blank it continues " / temporary password: Tmp-…". Copy that password now; it is not shown again.

![Acme Cloud Corp created: the form resets and the new company appears at the top of the directory](screenshots/admin/07-create-tenant-success.png)

If an e-mail is already registered anywhere on the platform the form keeps your input and reports "That email is already in use.":

![Duplicate e-mail rejected](screenshots/admin/08-create-tenant-duplicate-email.png)

**Starter configuration created for every new company** (`lib/tenant-setup.ts`). It is ordinary tenant data that the Company Admin can edit or delete.

| Starter metric | Type / format | Direction | Updated by |
|---|---|---|---|
| Adoption | Quantitative, percent | Higher is better | Import / Admin |
| Days to Renewal | Quantitative, number | Higher is better | Import / Admin |
| NPS | Quantitative, number | Higher is better | Import / Admin |
| Open Escalations | Quantitative, number | Lower is better | Import / Admin |
| Customer Sentiment | Qualitative, picklist (Advocate, Positive, Neutral, At-Risk, Detractor) | Higher is better | CSM & Manager |
| Executive Sponsor Engaged | Qualitative, boolean | Higher is better | CSM & Manager |

| Starter rule | Points | Flag |
|---|---|---|
| Renewal at risk: renewal inside 90 days with weak adoption or negative sentiment | −30 | Red |
| Low adoption (Adoption < 40) | −20 | Amber |
| Negative sentiment (At-Risk or Detractor) | −15 | none |
| NPS detractor territory (NPS < 0) | −10 | none |
| Multiple open escalations (≥ 2) | −15 | Amber |
| No executive sponsor engagement | −10 | none |

![The tenant directory after onboarding: Acme Cloud Corp, Growth, 1 / 15 seats](screenshots/admin/09-tenant-directory.png)

> Any e-mail address that is not demo data has been redacted in the screenshots of this manual.

### 2.4 Configure the tenant on its detail page

Click **Acme Cloud Corp** in the directory to open `/platform/tenants/[id]`.

![Tenant detail for Acme Cloud Corp](screenshots/admin/10-tenant-detail.png)

The header shows the company name, "Created … · N accounts · N metrics · N rules", the status pill and two actions:

| Control | Effect |
|---|---|
| **Inspect workspace →** | Enters the client workspace as the Super Admin (Section 4) |
| **Suspend company** | Two-step: the first click arms the button, which reads **Click again to confirm** for 4 seconds; the second click suspends. All sessions of the company's users are deleted and its users can no longer sign in. Audit: `tenant.suspend` |
| **Activate company** | Shown instead while suspended; restores access. Audit: `tenant.activate` |

![The armed Suspend button: nothing happens unless it is clicked again within 4 seconds](screenshots/admin/13-tenant-suspend-confirm.png)

**Company profile & plan.** Edit **Company name**, **Plan tier** and **Seat limit (used: N)**, then click **Save** ("Saved."). An empty name keeps the current name, an empty or zero seat limit keeps the current limit, and the field does not accept values below 1. The change is audited as `tenant.update` with `from` and `to` values. Lowering the seat limit below the number of active users does not disable anyone; it only blocks new users and re-enabling users until seats are free.

In the walkthrough the seat limit was raised from 15 to 20:

![Seat limit raised to 20 and saved](screenshots/admin/11-tenant-plan-saved.png)

### 2.5 Provision Company Admins

The **Company Admins** card lists every user of the tenant with the admin flag, with three actions per row:

| Button | Effect | Message | Audit action |
|---|---|---|---|
| **Disable** / **Enable** | Sets the user's status; disabling deletes their sessions. Enabling is refused when the tenant is at its seat limit | "{email} disabled." / "{email} enabled." / "Seat limit reached (N)." | `user.disable` / `user.enable` |
| **Reset password** | Generates a compliant temporary password and signs the user out everywhere | "Temporary password for {email}: Tmp-…" | `company_admin.reset_password` |
| **Revoke admin** | Removes the Company Admin flag (the user remains a normal user) | "{email} is no longer a Company Admin." | `company_admin.revoke` |

**Create new Company Admin.** Enter **Full name** and **Email**, click **Create admin**. The server checks the e-mail format ("Name and a valid email are required."), uniqueness ("That email is already in use.") and seats ("Seat limit reached (N). Raise the limit first."). On success: "Company Admin created: {email} / temporary password: Tmp-…". Audit: `company_admin.create`.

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

Each user's detail page (`/w/admin/users/[id]`) adds **Profile & reporting line** (with loop prevention: "Reports To would create a loop in the hierarchy."), **Additional access (cross-scope)** for extra business units or specific accounts (**Save additional access**), **Reset password**, **Disable (no transfer)** / **Enable**, and **Offboarding: Transfer / Reassign Book & Direct Reports** with **Transfer & offboard**.

### 2.7 Load and verify the initial Excel data

**Step 3: Import Excel / CSV** (`/w/admin/import`). Only Company Admins (and an inspecting Super Admin) can import.

1. **1 · Choose a file**: select `.xlsx`, `.xls` or `.csv`. The file is parsed in the browser: "acme-cloud-corp-accounts.xlsx: 6 data row(s), 10 column(s)."
2. **2 · Map columns**: columns are auto-matched by name. `Account Name`, `Account Owner`, `Business Unit` and `Renewal Date` map to account fields; columns whose names equal a metric map to that metric. Owner values are matched to users by e-mail or name, and business-unit values to units by name (or **create unit**). An unmapped column can become a new metric with **+ New metric**. The checkbox "Blank cells clear existing values (default: blanks are ignored)" controls blanks.
3. **3 · Import**: click **Import N row(s)**. Accounts are matched by name (case-insensitive): existing ones are updated, new ones created, and scores recalculate automatically.

![Column mapping for the Acme sample file](screenshots/admin/18-impersonation-import-mapping.png)

![Owner and unit value mapping, and the result: "Import complete: 6 created · 0 updated · 0 unchanged · 0 issue(s)"](screenshots/admin/19-impersonation-import-result.png)

Row-level problems never abort the whole file; they are listed, for example "Row 4 (Name): unknown owner — skipped" or a value error such as "\"abc\" is not a valid number for NPS". Up to 50,000 rows per file are accepted ("Too many rows (max 50,000 per file).").

**Step 4: Verify.** Open **Overview** and **Accounts** and check the counts and health against the client's expectations:

![Acme Overview after import: 6 accounts, 3 Green, 3 Red, 3 renewals inside 90 days](screenshots/admin/20-impersonation-overview-scored.png)

![Acme Accounts list](screenshots/admin/21-impersonation-accounts.png)

Note that **Lumen Edu Group** scores 70 (inside the Green band) but is shown **Red**: the rule "Renewal at risk" fired and its Red flag escalates the status. Flags can only make a status worse, never better. This is the expected behaviour and a useful point to explain to the client.

### 2.8 Hand over to the client

1. Exit inspection with **Exit to Platform Console** (Section 4.4).
2. Send the Company Admin their e-mail address and initial or temporary password through a secure channel, and the sign-in URL.
3. Ask them to sign in and change the password under **My profile**; the new password must meet the policy.
4. Confirm the audit trail (Section 5.1).

### 2.9 Onboarding checklist

| ✔ | Step | Where | Audit action to expect |
|---|---|---|---|
| ☐ | Company created with plan and seats | `/platform` | `tenant.create` |
| ☐ | Plan/seats adjusted if needed | `/platform/tenants/[id]` | `tenant.update` |
| ☐ | Second Company Admin created or promoted | `/platform/tenants/[id]` | `company_admin.create` / `company_admin.assign` |
| ☐ | Roles and business units created | `/w/admin/org` | `role.create`, `bu.create` |
| ☐ | Users created with reporting lines | `/w/admin/users` | `user.create` |
| ☐ | Initial data imported and scores verified | `/w/admin/import`, `/w` | `account.import`, `import.complete` |
| ☐ | Inspection exited | banner | `tenant.inspect.exit` |
| ☐ | Credentials delivered securely; client asked to change password | outside the app | `user.password.change` (when the client does it) |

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
| Create, rename, re-plan, change seats of a company | ✅ | ❌ | ❌ | ❌ |
| Suspend / activate a company | ✅ | ❌ | ❌ | ❌ |
| Create, promote, revoke, disable/enable, reset Company Admins | ✅ | ❌ | ❌ | ❌ |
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
| Update metrics marked **CSM & Manager updatable** | ✅ | ✅ | ◐ visible accounts | ◐ visible accounts |
| Update metrics marked **Import / Admin only** | ✅ | ✅ | ❌ ("{metric} is updated via data import / admin only.") | ❌ |
| Delete an account (its Child accounts become top-level; nothing else is deleted) | ✅ while inspecting | ✅ | ❌ | ❌ |
| See every Child of a Parent account they (or their subtree) own | ✅ | ✅ | ◐ when they own the Parent | ◐ when anyone in their subtree owns the Parent |
| Keep a Child's CSM inherited from a Parent owner outside their team | ✅ | ✅ | ❌ | ◐ the Parent's own CSM only |
| **Workspace: administration** (`/w/admin/*`) | | | | |
| Import Excel / CSV, download template | ✅ while inspecting | ✅ | ❌ | ❌ |
| Users & Access (create, edit, grants, disable, reset, offboard) | ✅ while inspecting | ✅ (cannot disable themself or remove their own admin flag) | ❌ | ❌ |
| Roles & internal Business Units (incl. nesting units, unit country and industry sector) | ✅ while inspecting | ✅ | ❌ | ❌ |
| Set a user's designation and country | ✅ while inspecting | ✅ | ❌ | ❌ |
| Metric Registry, Health Rules, Scoring & Schedule, Recalculate all | ✅ while inspecting | ✅ | ❌ | ❌ |
| Company Audit Log | ✅ while inspecting | ✅ | ❌ | ❌ |
| **Own account** | | | | |
| Change own password (policy enforced) | ✅ Platform Settings | ✅ My profile | ✅ My profile | ✅ My profile |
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
| "A user can't sign in" | **Users & Access**: is the user Disabled? Platform tenant detail: is the company Suspended? | **Enable** the user (needs a free seat), or **Reset password** and send the temporary password |
| "We can't add more users" | Subtitle "N of M seats used" | Raise **Seat limit** on the tenant detail page (exit first, or open it in the Platform Console) |
| "A CSM can't see an account" | Account owner, unit, the CSM's reporting line and **Additional access** | Correct the owner or reporting line, or grant the unit/account |
| "A manager sees too much" | Their subtree in **Reporting hierarchy**, their grants | Fix **Reports to** or remove grants |
| "A score looks wrong" | **Accounts** → the account: base score, fired rules with points and condition, band vs flag | Explain flag escalation, or correct the rule in **Health Rules** / thresholds in **Scoring & Schedule**, then **Recalculate** |
| "The import failed for some rows" | Import result list (row numbers and reasons) | Fix owners/units/values in the file and re-import; matching is by account name, so re-importing updates instead of duplicating |
| "A field can't be edited by CSMs" | **Metric Registry**: updated by "Import / Admin" vs "CSM & Manager" | Change the metric's editable-by setting |
| "Who changed this?" | **Company Audit Log** and the account's own log | Read actor, time and before → after details |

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

## Section 5: Audit Logging, Platform Settings, SQLite Backups & Incident Recovery

### 5.1 Audit logging

`lib/audit.ts` writes one row per action to `audit_log`. There are two scopes:

| Scope | Written by | Visible in |
|---|---|---|
| `platform` | Platform Console actions, inspection start/exit, Super Admin password change | **Platform Audit Log** |
| `company` | Actions inside a workspace | **Company Audit Log** of that tenant; when `via_impersonation = 1` also the **Platform Audit Log** |

**Platform Audit Log** (`/platform/audit`) shows every platform-scope row plus every company-scope row made while inspecting, newest first, latest 500. Filter with the company dropdown ("All companies" or one company) and the free-text box "Search action or details" (matches the action name or the details), then click **Filter**. Columns: **When**, **Actor** (with the amber "Super Admin (inspecting)" badge where applicable), **Company** ("Platform" for platform-wide rows), **Action**, **Details** (JSON details are flattened into "key: value" pairs).

![Platform Audit Log after the Acme onboarding](screenshots/admin/24-platform-audit-log.png)

![Filtered to Acme Cloud Corp with "tenant." to show the lifecycle: create, update, inspect start and exit](screenshots/admin/25-platform-audit-filtered.png)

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
| Companies | `tenant.create`, `tenant.update`, `tenant.suspend`, `tenant.activate` |
| Company Admins (platform) | `company_admin.create`, `company_admin.assign`, `company_admin.revoke`, `company_admin.reset_password`, `user.enable`, `user.disable` |
| Inspection | `tenant.inspect.start`, `tenant.inspect.exit` |
| Platform | `platform.settings.update`, `user.password.change` |
| Organisation (company) | `role.create`, `role.rename`, `role.delete`, `bu.create`, `bu.rename`, `bu.delete` |
| Users (company) | `user.create`, `user.update` (field-by-field before → after), `user.access_grants.set`, `user.enable`, `user.disable`, `user.reset_password`, `user.offboard_transfer`, `user.password.change` |
| Accounts & data | `account.create`, `account.update`, `account.metric.update`, `account.delete`, `account.import`, `import.complete`, `scores.recalculate_all` |
| Configuration | `metric.create`, `metric.update`, `metric.delete`, `rule.save`, `rule.delete`, `rule.activate`, `rule.deactivate`, `settings.update` |

The screens show the latest 500 rows. For older history query the database directly (read-only), for example:

```powershell
node -e 'const D=require(`better-sqlite3`);const d=new D(`data/retentia.db`,{readonly:true});console.table(d.prepare(`SELECT created_at,actor_email,action,details FROM audit_log WHERE scope=? ORDER BY id DESC LIMIT 50`).all(`platform`))'
```

Timestamps are stored in UTC (`datetime('now')`) and shown in the viewer's local time zone.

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

**First-day hardening:** sign in with the one-time password, choose your own password and set up your authenticator app (both required), optionally move the login to a named address, and set the brand name and domain.

### 5.3 SQLite backups

The whole platform state is one SQLite database in WAL mode: `data/retentia.db` plus `data/retentia.db-wal` and `data/retentia.db-shm` while the app is running (or the path in `RETENTIA_DB_PATH`). Copying only `retentia.db` while the server runs can miss recent writes still held in the `-wal` file.

**Recommended: online backup (server can stay up).** `better-sqlite3`'s backup API produces a consistent single-file copy:

```powershell
New-Item -ItemType Directory -Force data\backups | Out-Null
node -e 'const D=require(`better-sqlite3`);const d=new D(`data/retentia.db`);const f=`data/backups/retentia-`+new Date().toISOString().replace(/[:.]/g,`-`)+`.db`;d.backup(f).then(()=>console.log(`Backup written:`,f))'
```

**Alternative: cold copy.** Stop the server (Ctrl+C in its terminal), then copy all three files together:

```powershell
Copy-Item data\retentia.db* -Destination data\backups\ -Force
```

**Verify a backup.**

```powershell
node -e 'const D=require(`better-sqlite3`);const d=new D(process.argv[1],{readonly:true});console.log(d.pragma(`integrity_check`,{simple:true}),d.prepare(`SELECT COUNT(*) n FROM tenants`).get())' data\backups\retentia-YYYY-MM-DD.db
```

The first value must be `ok`.

**Profile photos are files, not database rows.** Uploaded avatars live in `data/uploads/avatars/` beside the database file. Include that folder in every backup and restore it together with the database, otherwise users' photos show as initials (preset avatars ship with the app in `public/avatars/` and need no backup):

```powershell
Copy-Item data\uploads -Destination data\backups\uploads-$(Get-Date -Format yyyyMMdd) -Recurse -Force
```

**Schedule.** Back up before every onboarding batch, before upgrades and before any bulk import or offboarding; daily otherwise. Keep at least 7 daily and 4 weekly copies off the machine. Backups contain bcrypt password hashes and customer data: store them encrypted with the same care as the live system.

**Restore.**

1. Stop the server.
2. Move the current `data/retentia.db`, `retentia.db-wal` and `retentia.db-shm` aside (do not delete them until the restore is confirmed).
3. Copy the chosen backup to `data/retentia.db`, and the matching `uploads` copy to `data/uploads`.
4. Start the server (`npm run dev`, or `npm start` for production) and sign in. All sessions in the backup are older than 10 minutes, so everyone signs in again.
5. Check **Companies**, a sample tenant and the **Platform Audit Log**.

⚠️ `npm run db:reset` deletes the database and creates an empty one with only the Super Admin. Never run it on a live system. `scripts/seed-demo.mjs` deletes and recreates the demo tenants "Northstar Cloud" and "Helix Robotics" and signs the Super Admin out.

### 5.4 Incident recovery checklist

| Incident | Immediate action | Recovery | Verify |
|---|---|---|---|
| **Client user locked out** | Check user status and company status | Company Admin (or you, inspecting) clicks **Enable** or **Reset password** | User signs in; `user.enable` / `user.reset_password` in the log |
| **Client's only Company Admin left or forgot password** | Open the tenant detail page | **Reset password** for the admin, or **Create admin** / **Assign as Company Admin** for a replacement; **Disable** the leaver | New admin signs in; `company_admin.*` rows |
| **Suspected compromised client account** | **Disable** the user (sessions are deleted at once) or **Suspend company** for a tenant-wide incident | Reset passwords, review **Company Audit Log**, re-enable | Audit shows no further actions from the account |
| **Company suspended by mistake** | Tenant detail → **Activate company** | Users sign in again (their old sessions were deleted) | `tenant.activate` |
| **Seat limit blocks onboarding** | Tenant detail → raise **Seat limit** | Retry adding the user | `tenant.update` with from/to seats |
| **Super Admin password forgotten** | On the server, with a backup taken first, set a new compliant hash (below) | Sign in and change it again in **Platform Settings** | `user.password.change` |
| **Super Admin account suspected compromised** | Stop the server; take a backup for forensics | Reset the password hash (below), start the server, review **Platform Audit Log** for unexpected `tenant.*`, `company_admin.*` and inspection rows | No unexplained rows after the reset |
| **Accidental data change (account deleted, bad import)** | Stop further edits; find the rows in the **Company Audit Log** | Re-import corrected data, or restore the last good backup (5.3). Account deletion is permanent in the app | Account counts and scores match the client's records |
| **Database corruption or disk failure** | Stop the server; copy the damaged files aside | Restore the most recent backup that passes `integrity_check` | `integrity_check` = `ok`; sign-in works |
| **Users repeatedly see "Your session has expired…"** | Confirm they are idle for 10 minutes; check the server clock | Explain the 10-minute policy; for long form work, navigate between pages | Banner appears only after real inactivity |

**Resetting the Super Admin password from the server** (replace the example password with a new one that meets the policy):

```powershell
node -e 'const D=require(`better-sqlite3`);const b=require(`bcryptjs`);const d=new D(`data/retentia.db`);const r=d.prepare(`UPDATE users SET password_hash=?, status=? WHERE is_super_admin=1`).run(b.hashSync(process.argv[1],10),`active`);d.prepare(`DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE is_super_admin=1)`).run();console.log(`updated`,r.changes)' "New@Passw0rd!"
```

Do not use `SUPERADMIN_PASSWORD` with `npm run db:init` for this: it only seeds a Super Admin when none exists and never changes an existing one.

### 5.5 Environment reference

| Variable | Effect |
|---|---|
| `RETENTIA_DB_PATH` | Path of the SQLite file (default `data/retentia.db`) |
| `SUPERADMIN_PASSWORD` | Password used when the Super Admin is first seeded (no default: a one-time password is generated and printed if unset; it must be changed at first sign-in) |
| `NODE_ENV=production` | Set by `npm start`; adds the `Secure` attribute to session cookies |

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
