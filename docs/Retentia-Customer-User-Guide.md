<!-- kicker: Retentia · Customer Documentation -->
<!-- footer: User Guide & Role-Based Playbook -->
<!-- description: Retentia user guide and role-based playbook for customer organizations -->

# Retentia User Guide & Role-Based Playbook

> **Audience:** Client Admins, Customer Success Managers (CSMs), and CS / Revenue leaders at organizations using Retentia
> **Applies to:** the Retentia customer workspace (`/w`) · Edition 1.4 · 17 December 2026 (adds: the **Alerts** workflow, score-drop alerts, a recommended action on each rule, and metric categories with health drivers by category. 1.3 added choosing your own password at first sign-in, sign-in lockout with Unlock, automatic Days to Renewal, red * on required fields, filters that apply on their own, reassigning several accounts at once, transfer vs. delete user, and safer imports: duplicate names, date order, number ranges, India-time dates. 1.2 added customer Parent / Child hierarchies; 1.1 the Dashboard, Amber naming, internal business-unit hierarchies, country fields and profile photos.) Sections 5.4 and 5.5 list what changed.
> **Example workspace:** every screenshot and number comes from *Northstar Cloud*, a fictional demo company with 12 accounts. All names, companies and e-mail addresses (`@northstar.demo`) are fictional.

## About this guide

Retentia turns the customer data your teams already keep in spreadsheets into a **Customer Health Score** for every account, flags accounts that need attention (**early-warning signals**), and gives each person a view scoped to the accounts they are responsible for.

This guide is organized by role. Read Part 1 first, then jump to the part for your role:

| If you are… | Your Retentia role | Start with |
|---|---|---|
| The person who sets up Retentia, manages users and uploads data | **Client Admin** (Company Admin) | Part 2 |
| A Customer Success Manager who owns a book of accounts | **CSM** (a user with no direct reports) | Part 3 |
| A team lead, director, VP or executive | **Leader** (a user with direct reports) | Part 4 |
| Anyone looking up a field, a threshold or an error | All roles | Part 5 |

**How Retentia talks about health.** Every scored account has a status and a score from 0 to 100. This guide uses three plain-language names for the three statuses:

| Status in the app | Plain-language meaning | Default score band |
|---|---|---|
| **Green** | Healthy: no action needed beyond normal cadence | 70–100 |
| **Amber** | At-Risk: something is slipping; act this week | 40–69 |
| **Red** | Critical: churn or renewal risk; act now and escalate | 0–39 |

A rule can also *flag* an account Amber or Red regardless of its score. Part 3 explains exactly how this works, with a worked example.

> **Amber was called "Yellow" in earlier releases.** Only the name changed: the 40–69 band, your rules, flags, saved filters and history all carry over untouched, and old links that say `status=yellow` still work.

**Your workspace at a glance.** The left sidebar is the same for everyone, with extra Company Admin pages for Client Admins:

| Sidebar item | What it is for | Who sees it |
|---|---|---|
| Overview | Portfolio KPIs (each card opens the matching accounts), top risks, health by internal business unit | Everyone |
| Dashboard | Live charts of health, business units, renewals, drivers and countries, with **Export to PDF** | Everyone |
| Accounts | Account directory with customer Parent / Child families, filters, export, account detail pages | Everyone |
| Alerts | Early warnings raised by rules and score drops, each with a recommended action; acknowledge, resolve, suppress or reopen them. The red badge counts the open ones | Everyone |
| Digest & Action Report | Weekly (or daily/monthly) list of risks, score drops, open alerts, renewals and stale data | Everyone |
| Import Excel / CSV | Upload and map spreadsheets | Client Admins |
| Users & Access | Add users, reporting lines, extra access, transfer and delete users | Client Admins |
| Roles & Business Units | Your own job titles and teams | Client Admins |
| Metric Registry | The signals your organization tracks | Client Admins |
| Health Rules | The rules that deduct or add points, raise flags and alerts, and carry a recommended action | Client Admins |
| Scoring & Schedule | Score bands, report cadence, renewal and staleness windows | Client Admins |
| Company Audit Log | Every change made in your workspace | Client Admins |
| My profile | Your photo or avatar, personal & employment details, and password | Everyone |

**Required fields** are marked with a red **\*** on every form, so you can see what must be filled in before you save.

Across the top of every page, the **header bar** shows your name, designation (or role), a country badge such as *US* or *DE* when you have set one, and your round profile picture. Select the picture to open **My profile** (section 1.4).

## Part 1 — Getting Started & Security

### 1.1 First-time sign-in

Retentia does not send invitation e-mails. Your Client Admin creates your user and gives you two things: your **work e-mail address** (your username) and a **temporary password**. The temporary password works **once**.

1. Open the Retentia address your company uses and go to the sign-in page.
2. Enter your e-mail and temporary password, then select **Sign in**.
3. Retentia shows **Choose your password**. Type a new password that meets the rules in section 1.2, type it again in **Confirm new password**, and continue. It must be different from the temporary password. Nothing else in Retentia opens until you have done this.
4. You land on **Overview**, already filtered to the accounts you are allowed to see.

The same happens whenever your Client Admin resets your password: the new temporary password works once, then you choose your own.

![Choose your password: shown after signing in with a temporary password](screenshots/admin/31-set-password.png)

![Retentia sign-in page](screenshots/workspace/01-sign-in.png)

If sign-in fails, Retentia shows an error above the form. The most common causes:

| Message or symptom | Cause | What to do |
|---|---|---|
| E-mail or password not accepted | Typo, or the temporary password was reset again | Re-type it; ask your Client Admin for a new temporary password |
| *This user is disabled. Contact your company admin.* | Your user was disabled (for example after a role change) | Ask your Client Admin to re-enable you |
| *Your company workspace is suspended. Contact the platform owner.* | Your organization's workspace is paused | Your Client Admin should contact Retentia support |
| *Too many failed sign-in attempts. For your security, sign-in is paused for 15 minutes. Try again then, or ask a Company Admin or the platform Super Admin to unlock you sooner.* | 5 wrong passwords in a row for your e-mail | Wait 15 minutes and try again with the right password, or ask your Client Admin to **Unlock sign-in** (or reset your password, which also unlocks you) |
| *The two passwords do not match.* (Choose your password) | The confirmation differs from the new password | Type the same password twice |
| *Choose a password different from the one you were given.* | You re-typed the temporary password | Pick your own password |

Every sign-in, failed sign-in and lock is recorded in your company's audit log with the time, IP address and browser, so your Client Admin can see if someone tried to guess a password.

### 1.2 Password rules

Every password set in Retentia (your own, a new user's, or a reset) must meet all four rules. Passwords that appeared in older Retentia guides are refused.

| Rule | Example that fails | Example that passes |
|---|---|---|
| At least **8 characters** | `Nor#1` | `Northstar#2027` |
| At least **1 uppercase letter** (A–Z) | `welcome1!` | `Welcome1!` |
| At least **1 number** (0–9) | `Welcome!!` | `Welcome1!` |
| At least **1 special character** (for example `! @ # $ % ^ & *`) | `Welcome12` | `Welcome12!` |

The checklist under the password box turns green rule by rule as you type, and the form will not submit until all four are met. If a password is rejected, Retentia shows: *"Password must be at least 8 characters long and include at least one uppercase letter, one number, and one special character."*

To change your password: **My profile → Change password**, enter your current password and the new one, then **Update password**.

![Live password-rule checklist on My profile: two of four rules met](screenshots/workspace/03-password-rules.png)

> **Tip:** use a passphrase such as `Renewal-Season-2027!`. It is long, easy to remember and meets every rule.

### 1.3 Ten-minute idle session timeout

To protect customer data, Retentia signs you out after **10 minutes without activity**.

- **What counts as activity:** opening a page, clicking a link, saving a form, applying filters, or running an import. Each one restarts the 10-minute clock, so you are never signed out while actively working.
- **What does not count:** reading a page without clicking, typing into a form you have not saved yet, or leaving a tab open in the background.
- **What you see:** your next click after the timeout takes you to the sign-in page with the banner *"Your session has expired after 10 minutes of inactivity. Please sign in again."* Sign in and continue.
- **What is lost:** only unsaved input on the page you were on. Everything you saved is kept.

![Sign-in page after an idle timeout](screenshots/workspace/02-session-expired.png)

> **Good habits:** save a long edit before stepping away; prepare large spreadsheets *before* opening the import page; always use **Sign out** on shared computers.

### 1.4 Your profile, photo and the header bar

Until you add a photo, the top-right corner shows a circle with your initials and a small camera badge. Select it (or **My profile** in the sidebar) to personalize your profile.

![Header before a photo is set: initials with a camera badge](screenshots/workspace/27-header-initials.png)

**Profile photo & avatar.** Either select **Choose image…** and pick a JPG, PNG or WebP photo of up to 2 MB, or select one of the six professional avatars (three male, three female). The choice saves immediately and the header picture changes at once. **Remove photo** goes back to your initials. Retentia checks that an upload really is an image, and only people in your own company can see your photo.

![My profile: profile photo and avatar picker](screenshots/workspace/38-profile-avatar.png)

**Personal & employment details.** Fill in what applies, then select **Save details**:

| Field | Notes |
|---|---|
| Employee designation | Your job title as you want it shown, e.g. *Senior Customer Success Manager*. Shown in the header instead of your role |
| Employee joining date | Date picker |
| Reporting manager | Read-only: your manager's name and e-mail, or *Top of hierarchy*. Your Client Admin changes it in Users & Access |
| Date of birth | Date picker; cannot be in the future. The audit log records only that it changed, never the date |
| Gender | Male, Female, Non-binary or Prefer not to say |
| Location / Country | Alphabetical list of every country, with common markets (United States, India, United Kingdom, Germany, Canada, Australia, Singapore, United Arab Emirates, France, Japan…) at the top. Type the first letters to jump |

![My profile: personal and employment details](screenshots/workspace/39-profile-details.png)

![Header after saving: designation, country badge and avatar](screenshots/workspace/40-header-avatar.png)

The **Change password** card with its four-rule checklist (section 1.2) stays at the bottom of the page.

## Part 2 — Client Admin Guide

As Client Admin you own the setup and the data. A typical first week looks like this:

| Day | Task | Page |
|---|---|---|
| 1 | Create your job titles and teams | Roles & Business Units |
| 1 | Add users and set reporting lines | Users & Access |
| 2 | Confirm the metrics you track | Metric Registry |
| 2 | Review or tune the health rules and score bands | Health Rules, Scoring & Schedule |
| 3 | Upload your first account spreadsheet | Import Excel / CSV |
| 3 | Check Overview and the Digest with your CS leader | Overview, Digest & Action Report |
| Weekly | Refresh data from your source systems | Import Excel / CSV |

### 2.1 Workspace setup: roles and internal business units

**Roles & Business Units** holds your own vocabulary. Nothing is hard-coded: use the titles and teams your organization already uses.

- **Roles** are job titles such as *CEO, VP of Customer Success, Director, CSM, RevOps Admin*. They label users and let you filter accounts by the owner's role. Roles do **not** grant permissions by themselves (see 2.2).
- **Internal Business Units** are **your own company's** teams, segments, regions or pods such as *Enterprise* and *Mid-Market*. Accounts and users can each belong to one unit, and units drive the "By internal business unit" panel on Overview.

#### Internal business units vs. customer Parent / Child accounts

Retentia has two different hierarchies, kept apart on purpose:

| | Internal Business Units | Customer Parent / Child accounts |
|---|---|---|
| Describes | **Your** organization: CS teams, sales regions, pods | **Your customer's** organization: a parent company and its subsidiaries |
| Example | *Global CS → EMEA CS Team → DACH Pod* | *Bluefin Logistics - HQ → Germany, India, China* |
| Set in | Roles & Business Units (`/w/admin/org`) | Each account's **Customer account hierarchy** (Accounts → New / Edit account) |
| Gives access through | Unit grants under Users & Access | Owning the Parent account (see 2.6) |
| Rolls up | Users, accounts and charts per unit | Family ARR, health counts and earliest renewal per Parent |

> An account can use both at once: *Bluefin Logistics - Germany* can be a Child of *Bluefin Logistics - HQ* **and** be served by your *EMEA CS Team* unit. Section 2.6 covers customer hierarchies.

Type several names separated by commas (for example `Enterprise, Mid-Market, SMB`) and select **Add** (roles) or **Add unit** (business units). Names can be renamed later and every page picks up the change.

![Roles & Business Units for Northstar Cloud](screenshots/workspace/06-roles-business-units.png)

#### Internal business-unit hierarchies (your regions, countries, industries)

Internal business units can be nested to any depth, so you can mirror how **your own company** is organized (for example your HQ, your German operations and the IT pod inside it):

| Unit | Parent | Country | Industry / sector |
|---|---|---|---|
| Global HQ | (top level) | United States | Pharma |
| Germany Operations | Global HQ | Germany | Automobile |
| Germany IT Division | Germany Operations | Germany | IT Sector |

To add a unit, enter its **Unit name**, pick a **Parent unit** (or *Top level*), optionally a **Country** (same list as user profiles) and an **Industry / sector** (type your own or pick a suggestion), then select **Add unit**. To change an existing unit, select **Edit** under its name: you can rename it, move it under another parent, or change its country and sector.

- **Loops are blocked.** The *Parent unit* list never offers the unit itself or any of its own sub-units, and Retentia rejects such a change if attempted.
- **Roll-up.** A parent includes its sub-units everywhere: the *Users* and *Accounts* columns show *n incl. sub-units*, the Overview's **By internal business unit** panel and the Dashboard add sub-units into the parent's row, filtering Accounts on a parent shows the accounts of all its sub-units, and granting someone a parent unit (section 2.2) gives them every sub-unit too. Pick the sub-unit itself when you want just that country or sector.
- **Country inheritance.** A unit without its own country shows its parent's country as *(inherited)*; the Dashboard's country breakdown uses it.
- **Deleting a unit** moves its sub-units up one level and clears the unit from its users and accounts. Nothing else is deleted.

![Business-unit hierarchy with country and sector tags and roll-up counts](screenshots/workspace/28-bu-hierarchy.png)

![Editing a sub-unit: parent, country and industry](screenshots/workspace/29-bu-edit-subunit.png)

### 2.2 Inviting and managing users

#### How access works

Retentia decides what each person sees from **three things**, not from their job title:

| Access source | What it gives | Set on |
|---|---|---|
| **Company Admin** checkbox | Sees every account and every Company Admin page | Users & Access |
| **Reporting line** ("Reports to") | A user sees their own accounts plus every account owned by anyone below them, at any depth | Users & Access |
| **Additional access** | Extra business units or specific accounts, for cover, backup or pod collaboration | User detail page |

Users who have direct reports are **Leaders**: they can also create accounts and edit account records (owner, unit, renewal date) within their scope. Users without direct reports are **CSMs**: they update the CSM-owned fields on the accounts they can see.

Example from Northstar Cloud: Maya Chen (CEO) → Daniel Brooks (VP of Customer Success) → Priya Nair (Director) → Jordan Lee and Sofia Martinez (CSMs). Jordan sees his 6 accounts; Priya sees Jordan's and Sofia's 12; Maya sees all 12. Alex Rivera (RevOps Admin) is a Company Admin and sees everything.

#### Add a user

1. Open **Users & Access**. The subtitle shows seats used against your plan (for example *6 of 25 seats used (Growth plan)*).
2. Under **Add user**, enter Name and work Email, and pick a Role, a Business Unit and **Reports to**. Optionally add their **Designation** and **Location / Country** (users can also set these themselves on My profile).
3. Leave **Password** blank to generate a compliant temporary password, or type one that meets the password rules. Either way it works once: the person chooses their own at their first sign-in.
4. Tick **Company Admin** only for people who manage the workspace.
5. Select **Add user**. The confirmation shows the user's e-mail and, if generated, the temporary password. Share it with the person securely (not in a group chat).

![Users & Access: add-user form and reporting hierarchy](screenshots/workspace/04-users-and-access.png)

The **Reporting hierarchy** below the form shows the whole tree, each person's role and unit, an *Admin* badge, and how many accounts, reports and extra access grants they have.

#### Change, cover, reset or offboard a user

Select a name to open the user detail page.

![User detail: profile, reporting line and additional access](screenshots/workspace/05-user-detail-access.png)

| Task | How | Notes |
|---|---|---|
| Change role, unit or manager | Edit **Profile & reporting line**, then **Save** | Retentia blocks a manager change that would create a loop |
| Set designation or country | Edit **Designation** and **Location / Country** in **Profile & reporting line**, then **Save** | Shown in that user's header bar and on the hierarchy (country code badge) |
| Cover a colleague on leave | **Additional access**: select their business unit or specific accounts (Ctrl/Cmd for several) and **Save additional access** | Granting a parent unit also covers all of its sub-units. Remove it when they return |
| Reset a password | **Reset password** | A new temporary password is shown once, to you; it works once and the person then chooses their own |
| Pause a user | **Disable (no transfer)** | Their accounts stay assigned to them; you cannot disable yourself |
| Hand over a book (promotion, team or project move, leave, training, exit) | **Transfer accounts & direct reports** (below) | Moves every owned account and direct report in one step. Never deletes anyone |
| Remove a person for good | **Delete user** (below), only after a transfer | Needs a reason; a backup is taken first |

![User detail: designation and country set by the Client Admin](screenshots/workspace/41-user-country.png)

#### Transfer accounts & direct reports

Use **Transfer** whenever someone's book has to move: a promotion, a move to another team or project, leave, training, or before they leave the company. Transfer never deletes the person.

1. Open the person on **Users & Access** and scroll to **Transfer accounts & direct reports**. The card says how many accounts and direct reports they have.
2. In **Transfer to**, pick the person who takes over. Anyone active can receive. Their **reporting manager** is listed first, marked *(reporting manager)*, as the fallback when no one else can take them yet; Retentia never picks it for you.
3. Keep **Also move additional access** ticked to hand over their extra units and accounts too. Tick **Disable {name} afterwards** only if the person should no longer sign in (it is off by default, because after a promotion or a team move they keep working).
4. Select **Transfer**. Retentia confirms *Transferred N account(s) and M direct report(s) to {name}.* and records it in the Company Audit Log.

![Transfer: the reporting manager is listed first as a fallback, Disable is off. Below, Delete user waits until the transfer is done](screenshots/workspace/56-user-transfer.png)

#### Delete user

Delete a user only when the person should disappear from Retentia, for example after they leave. Retentia makes sure nothing is left without an owner:

- **Transfer first.** While the person still owns accounts or has direct reports, the card says so and offers no delete button.
- **Reason.** Choose one: *Promotion, Transfer, Assigned a different project, Employee exit, Leave* or *Other* (then describe it in **Details**).
- **Confirm.** Type the person's e-mail address exactly, then select **Delete user**.
- You cannot delete yourself or the last active Company Admin.

Retentia first takes a backup, then removes the person and their sign-in e-mail. Their profile photo is deleted. The audit log keeps their actions, shown as *deleted user ({name})*, and records the reason. This cannot be undone from the app; ask your Retentia contact if a deletion was a mistake.

![Delete user after the transfer: reason and the typed e-mail confirmation](screenshots/workspace/57-user-delete.png)

![Users & Access confirms the deletion](screenshots/workspace/58-user-deleted.png)

> **Seat tip:** disabled users do not count towards your seat limit, and deleted users are gone. If you hit the limit, disable or delete leavers or ask your Retentia contact about your plan. If your plan was reduced below the number of active users, nobody is switched off, but you cannot add or re-enable users until you are back under the limit.

#### Reassign several accounts at once (restructuring, downsizing)

On **Accounts**, Client Admins and leaders see a tick box on every row and a tick-all box in the header.

1. Filter the list if it helps (for example **Owner** = the person whose accounts move).
2. Tick the accounts to move. The bar above the table shows *N selected*.
3. Choose the **New owner…**. Keep **Also move their child accounts that had the same owner** ticked to move a Parent's children with it (children with a different, exception CSM stay where they are).
4. Select **Reassign**. Retentia confirms *Reassigned N account(s) to {name}.* and writes one audit entry per account (*… (bulk reassignment)*).

The same rules apply as when you edit one account: leaders can only pick owners in their own team, and only accounts in their view can be moved.

![Three of Sofia's accounts ticked, new owner Jordan Lee](screenshots/workspace/53-bulk-reassign-bar.png)

![After Reassign: the confirmation, and the list now shows Sofia's remaining accounts](screenshots/workspace/54-bulk-reassign-done.png)

### 2.3 Your metrics and health rules (read before your first upload)

The **Metric Registry** lists the signals your organization tracks. Each metric has a format, a direction and an owner:

- **Format:** Percentage (%), Number (#), Currency ($), Picklist / Dropdown, or Boolean (Yes/No).
- **Direction:** *Higher is better* or *Lower is better* (for example Open Escalations).
- **Editable by:** *Import / Admin only* (system data you upload) or *CSM & Manager updatable* (judgement fields people maintain in the app).
- **Category:** *Adoption*, *Operational*, *Engagement*, *Sentiment*, *Commercial* or *Other*. The category groups health points by theme on the account page and the Dashboard (*Health drivers by category*, section 4.6).

![Metric Registry for Northstar Cloud](screenshots/workspace/07-metric-registry.png)

![Each metric shows its category; Add metric and Edit both have a Category list](screenshots/workspace/67-metrics-categories.png)

![Editing Product Adoption: Category = Adoption](screenshots/workspace/68-metric-category-select.png)

> **Categories after the 17 December update.** Metrics whose names match the starter metrics got their category automatically (Adoption → Adoption, Days to Renewal → Commercial, NPS and Customer Sentiment → Sentiment, Open Escalations → Operational, Executive Sponsor Engaged → Engagement). All other metrics start as **Other**: open each one, select **Edit** and pick the right category. Northstar Cloud's examples use ARR and Days to Renewal = Commercial, Product Adoption = Adoption, Client Attrition Risk = Sentiment, Executive Sponsor Sentiment = Engagement and Open Escalations = Operational.

**Health Rules** turn metrics into points and flags. Each rule has a name, a points value (negative deducts, positive adds), an optional **flag** (Amber or Red), and a condition built from metrics with AND/OR groups. The list shows how many accounts each rule currently fires on.

![Health Rules: rule builder and Northstar Cloud's six active rules](screenshots/workspace/08-health-rules.png)

Every rule also has two optional settings:

- **Recommended action:** one or two sentences (up to 500 characters) telling the account owner what to do when the rule fires, for example *Book an executive save call this week and agree a written recovery plan with the sponsor.* It is shown under the rule in *Health score explained*, on the rule's alerts, and in the Digest and its exports.
- **Raise an alert when this rule fires:** opens an **alert** on the account (section 3.8) that someone must acknowledge and resolve. Choosing an Amber or Red flag ticks this box for you; you can untick it, or tick it for a rule without a flag (its alerts are then *Info*). The alert closes by itself when the rule stops firing. Rules that already had an Amber or Red flag before 17 December were switched to raise alerts automatically.

In the rule list, a rule that raises alerts ends with **& alert**, and its recommended action is shown underneath.

![Health Rules: each rule with its recommended action; "& alert" marks rules that raise alerts](screenshots/workspace/64-rules-recommendations-alerts.png)

![Editing a rule: the Recommended action box and the Raise an alert tick box](screenshots/workspace/66-rule-editor-recommendation.png)

#### Score-drop rules (trend alerts)

A normal (*Metric*) rule looks at metric values. A **Score drop** rule looks at the health score itself: *alert when health drops by at least X points within N days*. Use it to catch an account that is sliding fast even before it reaches Red.

1. On **Health Rules**, under **New rule**, choose **Rule type → Score drop (trend alert)**.
2. Enter the **rule name**, the drop in points (**X**, 1–100) and the period in days (**N**, 1–365).
3. Optionally pick a **flag**: while the drop lasts, the account's status is at least that colour.
4. Add a **recommended action** and select **Add rule**.

How it is measured: Retentia compares today's score with the **highest score the account had in the last N days** (including its score just before the period began). If today's score is X or more points below that peak, the rule fires. A score-drop rule **adds or deducts no points**, and it always raises an alert. When the account recovers, or the drop falls out of the N-day window, the alert closes by itself.

![A score-drop rule: alert when health drops by at least 20 points within 7 days, Flag Red](screenshots/workspace/65-rule-editor-score-drop.png)

> New workspaces start with one score-drop rule, *Sharp health drop: 20+ points in 7 days* (Red flag). Workspaces created before 17 December do not have it; add one as above if you want it.

**Scoring & Schedule** sets the score bands and report timing. Saving recalculates every account immediately (very large workspaces, 2,000 accounts or more, are recalculated in the background within a minute, and Retentia says so).

![Scoring & Schedule settings](screenshots/workspace/09-scoring-schedule.png)

| Setting | Default | What it controls |
|---|---|---|
| Starting base score | 100 | Every account starts here before rules apply |
| Green at or above | 70 | Lower edge of Green |
| Amber at or above (else Red) | 40 | Lower edge of Amber; below this is Red |
| Reporting cadence | Weekly | Look-back window of the Digest: Daily = 1 day, Weekly = 7, Monthly = 30 |
| Upcoming renewal window (days) | 90 | Which renewals count as "upcoming" on Overview and the Digest |
| Manual field is stale after (days) | 30 | When a CSM-updatable field is flagged *Stale* |

> **Change control:** changing bands or rules rescores every account at once, which can make many accounts appear as "score drops" in the next Digest. Make configuration changes right after a Digest review, and tell your CS leaders before you do.

New workspaces start with a **starter configuration** (Adoption, Days to Renewal, NPS, Open Escalations, Customer Sentiment, Executive Sponsor Engaged, each with its category; six starter rules with recommended actions; and the score-drop rule above). Everything in it is editable. The examples in this guide use Northstar Cloud's customized configuration.

### 2.4 Preparing the Excel data upload

#### Get the template

On **Import Excel / CSV**, select **Download .xlsx Template**. It is generated from *your* workspace and has three sheets:

- **Accounts:** the header row in the right order, plus an example row starting `(delete this row)`.
- **Guide:** every column with its format, allowed values, direction and who can edit it.
- **Users:** the names and e-mails of active users, for the Account Owner column.

#### Columns in the standard account upload

The Northstar Cloud demo file `demo-accounts-upload.xlsx` uses exactly these columns. Your workspace's columns match your own Metric Registry.

| Column | Required? | Format | Rules and examples |
|---|---|---|---|
| **Account Name** | **Required** | Text | The match key. `Vertex Freight Systems` updates the existing account with that name (case-insensitive); a new name creates a new account |
| Account Owner | Optional | E-mail or full name | Must match an active user: `jordan.lee@northstar.demo` or `Jordan Lee` |
| Business Unit | Optional | Text | Your **internal** unit. Must match a unit (`Enterprise`, `Mid-Market`) or be created during mapping |
| Renewal Date | Optional | Date | Excel date, `YYYY-MM-DD` (`2027-02-06`), `31/03/2027`, `31-Mar-2027` or `March 31 2027`. If a date such as `03/04/2027` can be read two ways, Retentia asks for the file's date order. Two-digit years are refused |
| Parent Account Name | Optional | Text | Customer hierarchy: the exact name of this account's Parent account (another row in the same file, or an existing account). Leave blank for top-level / standalone accounts. See 2.6 |
| Child Segment Label | Optional | Text | The child's slice of its parent, for example `Germany`, `North` or `Automobile` |
| ARR | Optional | Currency | `420000`, `420,000`, `$420,000`, `₹4,20,000` or `Rs. 420000`. Not `420k`; 0 to 1 trillion |
| Product Adoption | Optional | Percentage | `34`, `34%`, or `0.34` in a cell formatted as % |
| Client Attrition Risk | Optional | Percentage | Same as above; lower is better |
| Executive Sponsor Sentiment | Optional | Picklist | One of `Champion`, `Supportive`, `Neutral`, `Concerned`, `Detractor` (any capitalization) |
| Days to Renewal | Optional | Number | `58` |
| Open Escalations | Optional | Number | `3`; lower is better |

A complete, valid row for one account looks like this (shown vertically for readability; in the spreadsheet it is one row):

| Column | Value for Vertex Freight Systems |
|---|---|
| Account Name | Vertex Freight Systems |
| Account Owner | jordan.lee@northstar.demo |
| Business Unit | Enterprise |
| Renewal Date | 2027-02-06 |
| ARR | $420,000 |
| Product Adoption | 34% |
| Client Attrition Risk | 22% |
| Executive Sponsor Sentiment | Concerned |
| Days to Renewal | 58 |
| Open Escalations | 3 |

#### Formatting rules

1. **One header row** in row 1, one account per row below it. Fully blank rows are skipped.
2. **Keep account names identical** from upload to upload. `Vertex Freight` and `Vertex Freight Systems` are two different accounts.
3. **Percentages:** a cell that *shows* `34%` is read as 34%. A plain number `34` is also 34%. A plain number `0.34` without % formatting is read as 0.34%, so format such cells as % in Excel first. Percentages must be between 0 and 100.
4. **Currency and numbers:** symbols (`$ € £ ₹`, `Rs.`, `INR`), a trailing `%`, spaces and thousands separators in international (`1,200,000`) or Indian (`12,00,000`) style are accepted. Anything that could be misread is refused rather than guessed: words and abbreviations (`N/A`, `420k`, `TBD`), European decimals (`1.200,50`), `(500)`, `12abc`. Money cannot be negative; other numbers stay within ± 1 trillion.
5. **Account names** must be unique in the file. If the same name appears twice, Retentia shows both rows and asks which one to keep (see *Upload and map columns*). Names cannot start with `=`, `+`, `-` or `@` (this protects anyone who opens an export in Excel), and are limited to 200 characters.
6. **Dates** are calendar days: `31/03/2027` is saved as 31 March 2027, never a day early or late.
7. **Picklists** must use one of the listed options exactly (capitalization does not matter). **Yes/No** fields accept `Yes/No`, `Y/N`, `True/False` or `1/0`.
8. **Blank cells are ignored** by default, so an empty cell never wipes existing data. Tick *Blank cells clear existing values* only when you really want blanks to erase values.
9. **Files:** `.xlsx`, `.xls` or `.csv`, up to 50,000 rows. If a workbook has several sheets you can pick the sheet after loading.
10. **Privacy:** the file is read inside your browser; only the mapped values are sent to Retentia.

#### Upload and map columns

1. Open **Import Excel / CSV** and choose your file in **1 · Choose a file**. Retentia confirms the number of data rows and columns.
2. In **2 · Map columns**, check the *Maps to* list. Columns are auto-matched by name: metric names match exactly, and common headers such as *Customer*, *CSM*, *Region* or *Contract End* map to Account Name, Account Owner, (internal) Business Unit and Renewal Date. *Parent Account Name* and *Child Segment Label* (or *Parent*, *Segment Label*, *Slice*) map to the customer account hierarchy. Set any column you do not need to **— Ignore —**, or select **+ New metric** to create a metric from it on the spot.
3. Review **Account Owner values → users** and **Business Unit values → units**. A value that does not match is outlined in amber and Retentia counts it (for example *1 owner value(s) not matched to an active user*). Pick the right user, or use *create unit* for a new business unit.
4. In **3 · Import**, resolve anything Retentia asks about (below), then select **Import N row(s)**. Scores recalculate automatically. Only one import per workspace can run at a time.

![Column mapping: every column auto-matched, sample values shown](screenshots/workspace/10-import-column-mapping.png)

**Before the import: duplicate names and date order.** Retentia never merges rows or guesses a date for you. The **Import** button stays disabled until both questions are answered:

- **Duplicate account names.** *"N account name(s) appear more than once in this file … Nothing is merged: choose the row to keep for each."* Each name is listed with every row's values. Pick the row to keep, or **Skip all rows for this name**. Shortcuts: **Keep the first row of each**, **Keep the last row of each**, **Skip all duplicated names**. Names count as the same regardless of capitals and spaces.
- **Date order.** *"Some renewal dates can be read two ways, e.g. row 2: "03/04/2027". How are dates written in this file?"* Choose **Day first: 03/04/2027 = 3 April 2027 (India, UK)** or **Month first: 03/04/2027 = 4 March 2027 (US)**. Retentia then shows how sample rows will be saved.

![A weekly refresh with Vertex Freight Systems twice and dates like 03/04/2027: Retentia asks before importing. (The owner sofia.martinez@… is unmatched because that user has been deleted.)](screenshots/workspace/59-import-date-order-duplicates.png)

![Choices made: last row kept, day-first dates. The Import button is now enabled](screenshots/workspace/60-import-choices-made.png)

#### Common upload errors and fixes

Retentia checks every value of a row before writing it: if one value in a row is invalid, the whole row is skipped and listed, so an account is never half-updated. Each problem is listed with its row number (the header is row 1). In the example below, the file had five deliberate mistakes and one owner typo:

![Validation results: an unmatched owner (amber) and five row-level issues](screenshots/workspace/12-import-validation-errors.png)

| Message | What happened | Fix |
|---|---|---|
| `Row 14: missing Account Name — skipped` | The Account Name cell is empty | Fill in the name or delete the row |
| `Row 9 (Summit Field Services): invalid renewal date "TBD" — skipped` | The whole row is skipped when the renewal date is unreadable | Use a real date or leave the cell blank |
| `Row 2 (Vertex Freight Systems): "420k" is not a valid number for ARR` | Text in a number or currency column; the row is skipped | Enter `420000` |
| `… must be between 0 and 100% (got 140)` | A value outside the allowed range | Correct the value |
| A name starting with `=`, `+`, `-` or `@` | Looks like a spreadsheet formula | Remove the leading character |
| Ambiguous renewal date | `03/04/2027` without a chosen date order | Choose the date order in the preview |
| *An import is already running for this company. Try again when it has finished.* | Someone else is importing right now | Wait for it to finish, then import |
| `Row 4 (Quantica Labs): "N/A" is not a valid number for Product Adoption` | Placeholder text in a percentage column | Leave the cell blank instead of typing N/A |
| `Row 6 (Nimbus Payroll): "Happy" is not an allowed option for Executive Sponsor Sentiment (…)` | Value outside the picklist | Use one of the listed options, or add the option in the Metric Registry |
| `"Maybe" is not Yes/No for …` | Invalid Yes/No value | Use Yes/No, Y/N, True/False or 1/0 |
| Amber owner, *not matched to an active user* | `j.lee@northstar.demo` is not a user e-mail | Map it to the right user in the mapping panel, or correct the file |
| *Map a column to Account Name to continue.* | No column mapped to Account Name | Map your name column |
| *Too many rows (max 50,000 per file).* | File too large | Split the file and import the parts |
| *Could not read file: …* | Corrupt or password-protected workbook | Re-save as `.xlsx` without a password |

> **Row numbers** count from the header (row 1) and skip fully blank rows. If your sheet has blank rows in the middle, filter them out before matching row numbers.

After fixing the file, upload it again. Re-importing is safe: unchanged values stay unchanged, and the result line tells you exactly what happened.

![Corrected weekly refresh: 2 updated, 10 unchanged, 0 issues](screenshots/workspace/13-import-refresh-success.png)

### 2.5 Running weekly and monthly data refreshes

**Weekly refresh (recommended, 15 minutes, before the Monday team meeting):**

1. Export the latest values from your source systems (product analytics for adoption, billing/CRM for ARR and renewal dates, support desk for escalations) into the template columns.
2. Keep Account Name exactly as in Retentia. Leave CSM-owned judgement columns (such as Executive Sponsor Sentiment) **blank** unless the source system is the owner, so you never overwrite what CSMs recorded in the app.
3. Import, read the result line, and fix any listed issues the same day.
4. Open **Digest & Action Report** and confirm the changes look right (for example: Copperleaf Insurance *Green 100 → Amber 55* after its adoption fell from 57% to 38%).
5. Check **Overview**: the Green / Amber / Red tiles, *Renewals ≤ 90d … at risk*, the **Top risks** list with each account's biggest driver, and the **By internal business unit** split should all reflect the new data.
6. Tell CSMs the refresh is done so they can triage (Part 3).

![Executive & Portfolio Health Dashboard (Overview) after the weekly refresh: KPIs, health distribution and early-warning alerts](screenshots/workspace/14-overview-dashboard.png)

**Monthly hygiene (30 minutes):**

| Check | Where | Action |
|---|---|---|
| Unassigned accounts | Accounts → Owner = *Unassigned* | Assign an owner |
| Accounts without a unit | Accounts → Business unit = *No unit* | Assign a unit |
| Not-scored accounts | Accounts → Status = *Not scored* | Add data, or select **Recalculate All Scores** |
| Stale CSM fields | Digest → section 4 | Remind owners |
| Leavers and movers | Users & Access | Offboard or update reporting lines |
| Rule effectiveness | Health Rules → "fires on N account(s)" | Retire rules that never fire; review rules that fire on almost everyone |
| Change history | Company Audit Log | Spot-check imports and configuration changes |

![Company Audit Log: imports, metric changes and who made them](screenshots/workspace/21-company-audit-log.png)

The audit log keeps the latest 500 changes with time, actor, account, action and details, and has a search box. Entries marked **Super Admin (inspecting)** were made by the Retentia platform team, for example while loading your initial data during onboarding.

### 2.6 Customer Parent / Child account hierarchies

Many customers buy through several entities: a global headquarters plus country subsidiaries, regional divisions or industry verticals. Retentia lets you keep each entity as its own account (own CSM, own health score, own renewal) and link them into a **family** under one **Parent account**, so the HQ relationship owner and your executives see the whole customer at once.

| Term | Meaning |
|---|---|
| **Top-level account** | An account with no parent. It is shown as **Standalone** until a child is linked to it, then as a **Parent** |
| **Parent account** | A top-level account with one or more Child accounts, for example *Bluefin Logistics - HQ* |
| **Child account** | An account linked under a Parent of the same company workspace, for example *Bluefin Logistics - Germany* |
| **Child categorization** | Set on the Parent: how its children are sliced, such as *Geography*, *Region*, *Business Unit*, *Industry Vertical*, or your own word |
| **Child segment / slice** | Set on each Child: its value in that categorization, such as *Germany*, *North* or *Automobile* |
| **Exception CSM** | A Child whose owner differs from the Parent's owner |

**Rules Retentia enforces.** A Child's parent must be in the same workspace and must itself be top-level (families are two levels: Parent → Children). An account cannot be its own parent, and an account that already has children cannot become a Child, so circular hierarchies are impossible. Every hierarchy change is written to the account's audit log.

#### Create a Parent account

1. Open **Accounts** and select **+ New account** (Client Admins and people leaders).
2. Enter the name, for example *Bluefin Logistics - HQ*.
3. Under **Customer account hierarchy**, keep **Top-level / Parent account** and, optionally, type or pick how its children are categorized (*Geography* for Bluefin).
4. Pick the **Account owner / CSM** (the HQ relationship owner), the renewal date and the metric values, then **Save**.

![New account: a top-level Parent whose children are categorized by Geography](screenshots/workspace/40-new-parent-account.png)

#### Create a Child account and the CSM default

1. Select **+ New account**, enter the name (*Bluefin Logistics - Germany*) and choose **Child account**.
2. Pick the **Parent account**. Retentia immediately sets **Account owner / CSM** to the Parent's CSM and shows *Defaulted to Parent Account CSM — you can override below as an exception.*
3. Type the **Child segment / slice** (*Germany*). When the Parent is categorized by Geography, the field suggests country names; for Region or Industry Vertical it suggests common values, plus any segments the family already uses.
4. Keep the inherited CSM, or pick a different person. A different person is shown as an **Exception CSM** in the form, on the account and in the family table.

![New Child account: the CSM is pre-filled from the Parent](screenshots/workspace/41-new-child-inherited-csm.png)

![Overriding the inherited CSM with an exception CSM](screenshots/workspace/42-new-child-exception-csm.png)

To turn an existing account into a Child (or back), open it and select **Edit account**: the same **Customer account hierarchy** box is there. An account that already has children can only be a Parent.

#### Reassigning the Parent's CSM

When you change the owner of a Parent account in **Edit account**, a checkbox appears: **Also update child accounts that currently share this CSM** (ticked by default). Children that had the old Parent CSM move to the new one; children assigned to a different, exception CSM keep their owner. Untick it to change only the Parent.

![Changing the Parent CSM, with the option to carry matching children along](screenshots/workspace/49-parent-csm-cascade.png)

#### Who sees the family

| Person | Sees |
|---|---|
| Owner of the Parent account, and everyone above them in the reporting line | The Parent **and every Child**, including children run by an exception CSM |
| Exception CSM who owns only a Child | Only their Child account. Its banner names the Parent for context, without a link; the Parent and sibling children stay hidden |
| Client Admins | Everything, as always |

The usual access sources (own book, reporting line, unit grants, account grants; see 2.2) still apply on top.

#### Accounts list: badges, filters and Family Roll-Up

- A Parent row carries a **Parent · 3 children** badge. Its visible children are listed directly beneath it with **↳ Child of Bluefin Logistics - HQ**, their segment tag (*Germany*) and, where it applies, **Exception CSM**.
- **All hierarchy types** filters to *Parent accounts*, *Child accounts* or *Standalone*; **All parent families** shows one Parent with its children.
- **Show Family Roll-Up** adds a column to each Parent row with the family's combined ARR and its Green / Amber / Red counts.
- Every account is still one row and is counted once in the page total, on Overview and on the Dashboard, so families never double-count.
- **Export .xlsx** adds *Parent Account Name*, *Child Segment Label* and *Hierarchy Type* columns.

![Accounts filtered to the Bluefin family with Family Roll-Up on](screenshots/workspace/46-accounts-family-rollup.png)

#### The Parent account page: family roll-up and slicing

A Parent account's page opens with **Account Family Roll-Up & Child Accounts**, calculated live from the Parent and the children you can see:

| Tile | How it is calculated (Bluefin example) |
|---|---|
| **Combined family ARR** | Parent ARR + all Child ARR: $500K + $250K + $150K + $100K = **$1.0M**, shown with the Parent's standalone $500K and the children's $500K |
| **Family health** | Counts of Green, Amber and Red accounts (2 · 1 · 1) and an overall family status from the ARR-weighted average score: (82×500 + 55×250 + 90×150 + 25×100) ÷ 1,000 = **71 → Green** (plain average when there is no ARR metric) |
| **Earliest family renewal** | The smallest days-to-renewal across the Parent and its children, naming the entity: **20 days, Bluefin Logistics - China** |
| **Child accounts** | How many children, and every CSM involved |

Below the tiles, select a segment chip (*All, China, Germany, India*) or a health chip (*Green, Amber, Red*) to slice the **child comparison table**: Child account, Segment, Assigned CSM (exception CSMs highlighted), Health, ARR, Days to renewal and an **Open →** link.

![Family roll-up tiles and the child comparison table](screenshots/workspace/43-parent-family-rollup.png)

![Sliced to Red children only](screenshots/workspace/44-parent-family-slice-red.png)

A **Child** account's page starts with a banner: *Part of Bluefin Logistics - HQ · Geography: Germany*, linking back to the Parent.

![Child account banner linking to its Parent](screenshots/workspace/45-child-account-banner.png)

#### Importing families

Add the optional **Parent Account Name** and **Child Segment Label** columns to your upload (section 2.4). Retentia first creates or updates every row, then links children to parents, so a parent may appear anywhere in the file. A new child without an Account Owner inherits its Parent's CSM. A row whose parent cannot be found, or whose parent is itself a Child, is imported without the link and listed as *hierarchy not applied — …* in the results.

![Import result: Brazil and Japan linked to the HQ; a child-of-a-child refused](screenshots/workspace/50-import-parent-child.png)

## Part 3 — Customer Success Manager (CSM) Daily Playbook

### 3.1 Your view

When you sign in, **Overview** shows only your book (plus anything shared with you): how many accounts you have, their average score, the Green / Amber / Red split, renewals inside the renewal window and how many of them are at risk, your top risks with their biggest driver, and a breakdown by internal business unit. If you own a customer **Parent account**, all of its Child accounts are in your view too, even those run by another (exception) CSM; if you own only a Child, you see that Child with its Parent's name for context (section 2.6).

![Jordan Lee's Overview: 6 accounts, 2 Red and 2 Amber](screenshots/workspace/22-csm-overview.png)

**Every KPI card is a shortcut.** Hover a card and it lifts; select it to open **Accounts** already filtered to exactly those accounts:

| Card | Opens |
|---|---|
| Accounts in view | All accounts in your view (`/w/accounts`) |
| Green / Amber / Red | Accounts with that status (`?status=green`, `?status=amber`, `?status=red`) |
| Renewals ≤ 90d | Accounts renewing between today and the end of the renewal window (`?renewal=90d`) |

The filter bar on Accounts shows the applied filters, so you can refine them further (for example add an owner) or select **Clear**. The rows in **By internal business unit** are links too.

![Overview KPI cards: hovering the Amber card](screenshots/workspace/30-overview-kpi-cards.png)

![Selecting Amber opens Accounts filtered to Amber](screenshots/workspace/31-accounts-from-amber-card.png)

### 3.2 How the Customer Health Score is calculated

Retentia's score is transparent: every point is traceable to a rule you can read.

1. **Start** at the base score (default **100**).
2. **Apply every active rule** whose condition is true for the account. Each fired rule adds its points (most rules deduct). A condition that needs a value the account does not have **never fires**: missing data does not penalize an account.
3. **Clamp** the result to the range 0–100. If deductions add up to more than 100, the score shows 0 and the page says *clamped from* the raw figure.
4. **Band** the score: Green at 70 or above, Amber at 40 or above, otherwise Red (your Client Admin may have changed these numbers).
5. **Apply flags:** if any fired rule carries an Amber or Red flag, the status becomes the **worse** of the band and the flag. A score of 80 with an Amber flag is shown as **Amber · 80**.

> **Final status = the worse of (score band, strongest rule flag).** That is why a high score can still be Amber or Red: a flag is an early-warning signal that cannot be averaged away.

#### Early-warning signals in the Northstar Cloud configuration

| Rule (early-warning signal) | Fires when | Points | Flag |
|---|---|---|---|
| Churn risk: attrition spike with weak adoption or a cold sponsor | Client Attrition Risk > 15% AND (Product Adoption < 40% OR Sponsor = Concerned OR Detractor) | −35 | Red |
| Renewal crunch: renewing within 90 days on weak adoption | Days to Renewal ≤ 90 AND Product Adoption < 50% | −25 | Amber |
| Executive sponsor has gone cold | Executive Sponsor Sentiment = Concerned OR Detractor | −20 | Amber |
| Low product adoption | Product Adoption < 40% | −15 | none |
| High-value account under-adopted | ARR ≥ $250,000 AND Product Adoption < 50% | −10 | Amber |
| Multiple open escalations | Open Escalations ≥ 2 | −10 | none |

#### Worked example: Copperleaf Insurance drops from Healthy to At-Risk

Copperleaf Insurance is a $188,000 ARR Enterprise account owned by Jordan Lee, renewing on 9 April 2027.

| Signal | 28 Nov (baseline) | 12 Dec (weekly refresh) |
|---|---|---|
| Product Adoption | 57% | **38%** |
| Client Attrition Risk | 9% | **13%** |
| Executive Sponsor Sentiment | Supportive | **Concerned** |
| Days to Renewal | 120 | 118 |
| Open Escalations | 1 | **2** |

**28 November.** No condition is true, so no rule fires: score = 100 → **Green · 100 (Healthy)**.

**12 December**, after the weekly refresh, three rules fire:

| Step | Rule | Why it fires | Running score |
|---|---|---|---|
| Start | Base score | | 100 |
| 1 | Executive sponsor has gone cold | Sentiment = Concerned | 100 − 20 = 80 (Amber flag) |
| 2 | Low product adoption | 38% < 40% | 80 − 15 = 65 |
| 3 | Multiple open escalations | 2 ≥ 2 | 65 − 10 = **55** |
| Not fired | Churn risk | Attrition 13% is not above 15% | |
| Not fired | Renewal crunch | 118 days is outside 90 days | |
| Not fired | High-value under-adopted | ARR $188,000 is below $250,000 | |

Score 55 falls in the Amber band (40–69) and the strongest flag is Amber, so the status is **Amber · 55 (At-Risk)**, a drop of 45 points in one week.

![Copperleaf Insurance: the health score explained line by line, with score history](screenshots/workspace/17-account-detail-score.png)

#### What else *Health score explained* shows (from 17 December)

- **Drivers by category:** chips at the top add up the points of the fired rules by metric category, for example *Engagement −55 · Commercial −25*. A rule belongs to the category most of its metrics are in (on a tie, the first metric's category).
- **Category label** next to each fired rule.
- **Recommended action:** the rule's advice, in blue, under each fired rule that has one.
- **Trend alert** lines (pink) for score-drop rules that fire, for example *Health dropped 55 points in 7 days (75 → 20)*. They show **0** points because a score-drop rule never changes the score; its flag can still change the status.

![Lumen Logistics: drivers by category, recommended actions and a trend alert](screenshots/workspace/74-account-explained-categories.png)

**What happens if nothing changes?** Two more signals are close to their thresholds:

- If attrition risk rises above 15% next week, *Churn risk* fires too: 55 − 35 = **20, Red** (and a Red flag).
- Once a weekly refresh reports 90 or fewer *Days to Renewal* (from about 9 January 2027) with adoption still under 50%, *Renewal crunch* fires as well: 20 − 25 = −5, clamped to **0, Red**.

The early warning therefore gives you roughly four weeks to recover adoption and re-engage the sponsor before the account becomes Critical.

### 3.3 Daily triage routine (15 minutes)

| Minute | Do this | Where |
|---|---|---|
| 0–3 | Scan your Red and Amber counts and the *Renewals ≤ 90d … at risk* tile | Overview |
| 3–6 | Work your **open alerts**, Red first: acknowledge each one you are taking on, and resolve or suppress the ones that are dealt with (section 3.8) | Alerts |
| 6–9 | Open each account marked **▼ status worsened** and read *Health score explained* and its **Recommended action** lines | Digest → section 1 |
| 9–12 | For each Red account renewing in ≤ 30 days (shown in red in Digest section 3), confirm a plan with the customer is in place or book one | Digest → section 3 |
| 12–15 | Update any of your **Stale** judgement fields | Digest → section 4, account page |

The **Digest & Action Report** compares today's scores with the start of the reporting period (7 days back for a weekly cadence):

- **Section 1 · Red / Amber accounts and score drops:** every Red or Amber account plus any account whose score fell, sorted with *status worsened* first. It shows the status now, at period start, the change, the top three drivers and up to three **recommended actions** (from the fired rules, worst first). *new / no baseline* means the account had no score at the start of the period.
- **Section 2 · Open alerts:** every open or acknowledged alert on the accounts in your view, worst first, with its recommended action, owner, age and status; you can act on them right there (section 3.8).
- **Section 3 · Upcoming renewals:** renewals inside the renewal window, soonest first; 30 days or fewer is highlighted.
- **Section 4 · Stale manual fields:** CSM-updatable fields never set, or not refreshed within the staleness window (default 30 days).

![Digest & Action Report: Copperleaf flagged "status worsened", Green 100 → Amber 55](screenshots/workspace/19-digest-action-report.png)

![Digest section 4 (section 3 before 17 December): Executive Sponsor Sentiment is stale on two accounts](screenshots/workspace/20-digest-stale-fields.png)

![Digest section 1 now lists the recommended actions of the fired rules](screenshots/workspace/76-digest-recommended-actions.png)

![Digest section 2 · Open alerts](screenshots/workspace/77-digest-open-alerts.png)

**Triage decision guide:**

| You see | Likely meaning | Typical action this week |
|---|---|---|
| Red + Churn risk fired | Attrition rising with weak adoption or a cold sponsor | Escalate to your manager; book an executive call; agree a recovery plan |
| Red or Amber + Renewal crunch fired | Renewal close with weak adoption | Start renewal motion now; adoption workshop; confirm decision-maker |
| Amber + Sponsor gone cold | Relationship risk | Request an executive sync; send a value summary |
| Amber + Low adoption only | Usage gap | Enablement session; check licences vs. active users |
| Score drop but still Green | Early drift | Note it; check again after the next refresh |
| *Sharp health drop* alert | The score fell fast, even if it is not Red yet | Read what changed in *Health score explained*; follow the alert's recommended action |
| *Stale* badge | Your judgement is out of date | Update the field after your next touchpoint |

### 3.4 Finding accounts: directory, filters and search

**Accounts** lists every account in your view with its health badge, owner, unit, renewal date and every metric value.

![Account directory: health badges and every metric in one table](screenshots/workspace/15-account-directory.png)

![Picking an owner filters at once; Clear resets (Client Admins also see the tick boxes for reassigning, section 2.2)](screenshots/workspace/52-accounts-filter-auto.png)

Combine the filters. They apply on their own: a dropdown filters as soon as you pick a value, and the search box filters after a short pause (or when you press Enter). **Clear** appears while any filter is set and resets them all.

| Filter | Options | Example question it answers |
|---|---|---|
| Search account | Part of a name | "Where is Kestrel?" |
| Status | Red, Amber, Green, Not scored | "Which of my accounts are Critical?" |
| Owner | Any user, or *Unassigned* | "What does Sofia own?" |
| Business unit | Any unit, or *No unit*. A parent unit includes its sub-units | "How is Enterprise doing?", "Everything under Global HQ" |
| Renewal window | Any renewal date, or renewing in ≤ 30 / 60 / 90 days (and your renewal window) | "What renews this quarter?" |
| Owner role | Any role | "Accounts owned by Directors" |

Filters live in the page address (for example `/w/accounts?status=amber&renewal=90d&bu=12`), so you can bookmark or share a filtered list; colleagues still only see accounts inside their own view.

**Export .xlsx** downloads exactly what the filters show, for QBR decks or offline analysis.

![Accounts filtered to renewals in the next 90 days (opened from the Renewals card)](screenshots/workspace/32-accounts-renewals-filter.png)

![Filtering on a parent unit (Global HQ) rolls up all of its sub-units](screenshots/workspace/33-accounts-bu-rollup.png)

![Filtered to Red accounts in Enterprise: 3 accounts, $1,025,000 ARR](screenshots/workspace/16-account-directory-filtered.png)

### 3.5 Running a pre-QBR health review

Use this checklist two weeks before each Quarterly Business Review:

1. **Open the account page** and read *Health score explained*: note every fired rule and its points. These are the talking points the customer should hear from you before they feel them.
2. **Read Score history** (latest 12 changes; a new entry is added only when the score or status changes). Describe the trend in one sentence, such as *"Green 100 on 28 Nov, Amber 55 on 12 Dec"*.
3. **Check every metric's Last updated date** and source (*via import* or the person who updated it). Refresh any value marked **Stale** after your prep call.
4. **Read the Account audit log** for context: owner changes, renewal date moves, recent interventions and their notes.
5. **Build the QBR story:** the value delivered (Green signals), one or two risks (fired rules) with the recovery plan, and the renewal timeline (days to renewal in the page header).
6. **Export** the account list (Accounts → filter → Export .xlsx) if you need numbers for slides.

![Account page: metrics with owners, freshness and the account audit log](screenshots/workspace/18-account-detail-metrics-audit.png)

### 3.6 Logging interventions

Retentia records your interventions through the **CSM-updatable fields** on each account, with a note that is kept in the audit log. Fields marked *Import / Admin only* come from data uploads and cannot be edited by CSMs.

1. Open the account and scroll to **Metrics**.
2. Next to a field marked **CSM & Manager updatable**, select **update**.
3. Choose or enter the new value, and write what you did in **Optional note (kept in audit log)**: date, who you met, and what was agreed.
4. Select **Save**. The score recalculates immediately.

![Jordan Lee logs an executive sync on Orchid Biosciences](screenshots/workspace/23-csm-log-intervention.png)

In the example, Orchid Biosciences was **Amber · 65** because its sponsor sentiment was *Concerned* (−20, Amber flag) and adoption was 36% (−15). After Jordan's executive sync he sets sentiment to *Supportive* with the note *"Exec sync with CFO on Dec 11: adoption plan agreed, sponsor re-engaged"*. The sponsor rule stops firing: 100 − 15 = **Green · 85**. The score history and audit log now show the intervention and its effect, and the *Stale* badge is gone.

![After the intervention: Green · 85, with the change recorded in score history](screenshots/workspace/24-csm-intervention-result.png)

> **Write notes for your successor.** A good note answers *what happened, with whom, what was agreed, and what is next*: "12 Dec – QBR with VP Ops; agreed 3 enablement sessions in Jan; next check 15 Jan."

To change several of your fields at once, use **Update fields** at the top of the account page (leaders and Client Admins see **Edit account**, which also changes the owner, unit and renewal date).

### 3.7 Renewal Date and Days to Renewal

Days to Renewal has **one source per account**: the **Renewal date** when the account has one, and a typed number only when it does not.

- **With a Renewal date, it is automatic.** When a Leader or Client Admin picks or changes the **Renewal date** on **+ New account** or **Edit account**, Retentia shows **Days to Renewal (automatic)** as a read-only box marked *⟳ from Renewal Date*, with the number of calendar days from today. Under the date it says, for example, *Renewal in 60 days · Days to Renewal follows this date*. There is nothing to type: to change the number, change the Renewal date.
- **It counts down by itself.** Every day (India time), Retentia recalculates Days to Renewal for every account that has a renewal date and rescores those accounts, so rules such as *renewal inside 90 days* fire on the right day without anyone typing a number.
- **On the account page** the Metrics table shows the number with an *⟳ auto · in 60 days* badge instead of the **✎ update** button, and *Last updated* reads *auto, from Renewal Date*. The page header reads, for example, *Renewal: 15 Feb 2027 (in 60 days)*. Once the date has passed it reads *passed 5 days ago* in red.
- **In an import**, a Days to Renewal column is used only for accounts that have no Renewal date after the import. For the others the Renewal date wins and the column is ignored (nothing is logged for it).
- **Without a Renewal date** the field stays a normal number box with the hint *No Renewal Date yet, so this number stays as typed*. Clearing an account's Renewal date hands the number back to typing.
- Renewal dates are calendar days: the date you pick is the date saved, and "today" is the India calendar day for everyone in your workspace.

![Edit account: with a Renewal date, Days to Renewal is automatic and read-only](screenshots/workspace/61-days-to-renewal-automatic.png)

![Account page: the auto badge replaces the update button, and Last updated says where the number comes from](screenshots/workspace/62-days-to-renewal-account-page.png)

![No Renewal date: Days to Renewal is typed, with a hint to set a date](screenshots/workspace/63-days-to-renewal-no-date.png)

### 3.8 Working your alerts

An **alert** is an early warning that needs a person to act on it. Retentia opens one when a rule with *Raise an alert* fires on an account, or when a score-drop rule fires (section 2.3). There is at most **one active alert per account and rule**: if the rule keeps firing, the same alert stays open; it is not repeated every day.

**Where you see alerts**

| Place | What it shows |
|---|---|
| **Alerts** in the sidebar | All alerts on the accounts in your view. The red badge counts the open and acknowledged ones |
| Account page → **Alerts** | That account's active alerts, plus a *History* list of closed ones |
| Dashboard → **Open alerts** tile | How many are active, split Red / Amber / Info; select it to open the Alerts page (it follows the business-unit selector) |
| Digest → section 2 | Open alerts in your view, worst first; also in the Digest export (*Open Alerts* sheet) |

You see exactly the alerts of the accounts you can see; anyone who can see an account can act on its alerts.

![Alerts: severity, the rule and why it fired, the recommended action, owner, age and status](screenshots/workspace/71-alerts-page.png)

**Filters** (they apply on their own): status (*Open + Acknowledged* by default, or Open, Acknowledged, Suppressed, Resolved, All statuses), severity (Red, Amber, Info), owner (or Unassigned), internal business unit (with sub-units, or No unit), category (or *None (score drops)*), and type (*Rule alerts* or *Score drops*).

**Severity** is the rule's flag: Red, Amber, or **Info** for a rule without a flag.

**The alert's life**

| Status | Meaning | What you can do |
|---|---|---|
| **Open** | New; nobody has taken it on yet | **Acknowledge**, **Resolve…**, **Suppress…** |
| **Acknowledged** | Someone is working on it; the page shows who and when | **Resolve…**, **Suppress…** |
| **Resolved** | Closed, with a resolution and notes | **Reopen** |
| **Suppressed** | Hidden on purpose, with a reason and notes, until a date or until the rule stops firing | **Resolve…**, **Reopen** |

- **Acknowledge** takes one click.
- **Resolve…** asks for a **Resolution** (*Recovered*, *Customer churned*, *False positive*, *Data corrected* or *Other*) and **Notes**. Both are required.
- **Suppress…** asks for a **Reason** (*Known issue*, *Planned change*, *Data delay*, *Not relevant* or *Other*), **Notes**, and an optional **Suppress until** date (today to one year ahead). With no date, the alert stays suppressed until the rule stops firing. After the date, if the rule still fires, the same alert opens again by itself.
- **Reopen** puts a resolved or suppressed alert back to Open (refused if the same rule already has another active alert on that account).

![Resolving an alert: a resolution type and notes are required](screenshots/workspace/72-alert-resolve-form.png)

![Suppressing an alert: reason, notes and an optional end date](screenshots/workspace/73-alert-suppress-form.png)

**Alerts close by themselves.** When the rule stops firing (the data improved, the rule was changed, deactivated or deleted, or *Raise an alert* was turned off), Retentia resolves the alert as *Cleared automatically* with a note saying why. If the rule fires again later, a new alert opens.

**When alerts are checked.** Every time an account is scored (an import, an edit, **Recalculate All Scores**, a rule change) and once a day, on the first visit to the workspace. Every alert change, by a person or by Retentia, is written to the audit log.

![Account page: the Alerts section, with one alert acknowledged by Alex Rivera](screenshots/workspace/75-account-alerts-section.png)

> **Resolve with a useful note.** Your note is what the next person reads when the same alert comes back: say what was done and what changed, for example *"Recovery call held 17 Dec; adoption plan agreed with the champion; check usage on 7 Jan."*

## Part 4 — Leaders & CXO Executive Guide

### 4.1 Your view

Leaders see their own accounts plus every account owned by anyone in their reporting line. Maya Chen, Northstar's CEO, sees all 12 accounts; a Director sees their CSMs' books; a VP sees all of their Directors' teams.

![Executive Overview: portfolio health, top risks and health by business unit](screenshots/workspace/25-executive-overview.png)

### 4.2 Reading portfolio retention and ARR risk

The Overview tiles answer the first three executive questions in seconds:

| Question | Where to look | Northstar Cloud on 12 Dec 2026 |
|---|---|---|
| How healthy is the portfolio? | Green / Amber / Red tiles and *Avg score* | 7 Green (58%), 1 Amber (8%), 4 Red (33%); average 63 |
| What is at risk this quarter? | *Renewals ≤ 90d* tile | 6 renewals, **4 at risk** (Red or Amber) |
| Where are the problems concentrated? | *By internal business unit* | Enterprise holds 3 of the 4 Red accounts |

Retentia scores accounts; ARR is one of your metrics. The **Dashboard** (section 4.6) charts the ARR share by status automatically; to dig into the numbers, open **Accounts**, filter by status, and read or export the ARR column. For Northstar Cloud:

| Health status | Accounts | ARR | Share of ARR |
|---|---|---|---|
| Green (Healthy) | 7 | $955,000 | 42.8% |
| Amber (At-Risk) | 1 | $188,000 | 8.4% |
| Red (Critical) | 4 | $1,086,000 | 48.7% |
| **Total** | **12** | **$2,229,000** | **100%** |

The renewal view sharpens it further: the 6 accounts renewing in the next 90 days carry $1,312,000 of ARR, and **$1,086,000 of that (83%) is Red**. That single number is the headline for the executive team.

### 4.3 Spotting systemic churn patterns

Look across segments, owners and drivers, not just at individual accounts:

| Lens | How | What Northstar's data shows |
|---|---|---|
| **Segment** | Overview → *By internal business unit*; Accounts → filter by unit and status | Enterprise: 3 Red accounts, $1,025,000 ARR (59% of Enterprise ARR). Mid-Market: 1 Red, $61,000 |
| **Owner** | Accounts → filter by owner | Jordan Lee: 2 Red ($760,000) of a $1,535,000 book. Sofia Martinez: 2 Red ($326,000) of $694,000 |
| **Driver** | Digest → *Top drivers*; Dashboard → *Health drivers by category*; Health Rules → *fires on N account(s)* | All 4 Red accounts fire *Churn risk*, *Renewal crunch* and *Sponsor gone cold* together |
| **Trend** | Digest → *Change* and *status worsened* | 1 account worsened this period (Copperleaf, −45) |
| **Data quality** | Digest → section 4 | Stale sentiment hides risk; push owners to refresh |

**Interpreting a pattern.** When the same three rules fire together on every Red account, the issue is systemic rather than individual: a weak adoption programme in the run-up to renewal combined with lost executive sponsorship. The response is a programme (for example, an Enterprise adoption sprint and an executive sponsor plan for every renewal under 120 days), not four separate rescue calls.

![Leader's Digest: every Red driver and every upcoming renewal in one report](screenshots/workspace/26-executive-digest.png)

### 4.4 Weekly executive review (30 minutes)

Run it after the weekly data refresh, with the VP of CS, CS Directors and RevOps.

| Time | Agenda item | Source in Retentia | Output |
|---|---|---|---|
| 5 min | Portfolio pulse: Green / Amber / Red counts, average score, at-risk renewals | Dashboard (or Overview) | Trend vs. last week |
| 10 min | What worsened: every *status worsened* account, and Red alerts still open | Digest sections 1–2, Alerts | Owner + next step for each |
| 10 min | Renewal pipeline: next 90 days, Red/Amber first | Digest section 3 | Commit / at-risk call per renewal |
| 5 min | Data hygiene: stale fields and unassigned accounts | Digest section 4, Accounts | Owners to fix by Friday |

**Export .xlsx** on the Digest produces a workbook with *Risks & Score Drops* (now with a *Recommended actions* column), *Open Alerts*, *Upcoming Renewals* and *Stale Manual Fields* sheets for the meeting pack.

### 4.5 Monthly executive pipeline and NRR review (60 minutes)

Retentia gives you the health side of the revenue picture. Combine it with your billing data for the net revenue retention (NRR) discussion:

1. **Health-weighted renewal pipeline.** Export Accounts filtered to renewals in the next 90–180 days and group ARR by status. Treat Green as *commit*, Amber as *at risk* and Red as *critical*.
2. **Gross retention exposure.** If every Red renewal were lost: (ARR in scope − Red ARR) ÷ ARR in scope. Northstar's 90-day renewals: ($1,312,000 − $1,086,000) ÷ $1,312,000 = **17% retained**. This worst case shows why the Red accounts dominate the agenda.
3. **NRR.** NRR = (starting ARR + expansion − contraction − churn) ÷ starting ARR. Retentia does not hold expansion or contraction amounts; take them from billing/CRM. To track expansion potential in Retentia, your Client Admin can add a currency metric such as *Expansion Pipeline* and import it with the weekly refresh.
4. **Systemic themes.** Review the month's most frequent drivers (Health Rules → *fires on N account(s)*) and agree one programme per theme.
5. **Model governance.** Agree any rule or threshold change with the Client Admin, schedule it right after a Digest review, and expect a one-off wave of "score drops" when it is applied.

> **Cadence tip:** the Digest compares against the start of the reporting period. For a month-over-month view, ask your Client Admin to switch **Reporting cadence** to *Monthly* for the review day and back to *Weekly* afterwards.

### 4.6 The Dashboard: live charts and Export to PDF

**Dashboard** sits between Overview and Accounts in the sidebar. Everyone can open it, and it always uses the same visibility as your Accounts list: a CSM sees their book, a leader their team's, a Client Admin the whole company. The figures are read from the live database every time the page loads, so they always match Overview and Accounts.

| Chart | What it shows | Use it to answer |
|---|---|---|
| KPI strip | Accounts, average health score (with its 12-week change), at-risk renewals in 90 days, ARR at risk in 90 days when your workspace has an ARR metric, and **Open alerts** (Red · Amber · Info; select it to open Alerts) | "Are we better or worse than last quarter?" |
| Portfolio health distribution | Donut of Green / Amber / Red / Not scored with counts and percentages, plus the **ARR share by health** bar when an ARR metric exists. Each status links to the filtered Accounts list | "How much revenue sits in Red?" |
| Health & risk by internal business unit | Stacked bar per internal unit in hierarchy order; parents include their sub-units. Each unit name opens its accounts | "Which of our regions or teams is driving risk?" |
| Renewal pipeline & risk horizon | Upcoming renewals in ≤ 30 days, 31–60, 61–90 and > 90 days, split by status, with the ARR in each window | "What do we have to save this quarter?" |
| Average health score trend | Average score of the accounts in view at the end of each of the last 12 weeks, with the Green and Amber thresholds as dashed lines | "Is the portfolio improving?" |
| Health drivers by category | Total health points lost in each metric category (Adoption, Operational, Engagement, Sentiment, Commercial, Other) across the accounts in view, and how many accounts lose points there | "Is our problem adoption, relationships or commercial?" |
| Top fired early-warning drivers | The rules that deduct points or raise a flag, by how many accounts they fire on | "Which programme fixes the most accounts?" |
| Regional / country breakdown | Accounts by the country of their internal business unit (inherited from parent units), split by status | "How healthy is Germany vs. the US?" |
| Top parent account families | Shown when customer Parent / Child families exist in your view: up to six Parents ranked by combined family ARR, with family size, Green / Amber / Red mix, overall family health and earliest renewal. Each name opens the Parent's family roll-up. Portfolio figures above still count each account once | "Which multi-entity customers matter most, and are they healthy?" |

![Dashboard: Top parent account families](screenshots/workspace/47-dashboard-parent-families.png)

Hover any bar or segment for its exact value, or open **View as table** under a chart for the numbers. The **Business unit** selector above the charts narrows the whole page to one unit and its sub-units.

![Dashboard (top): KPI strip, health distribution with ARR share, and health by business unit](screenshots/workspace/35-dashboard-top.png)

![Dashboard (bottom): renewal pipeline, score trend, top drivers and country breakdown](screenshots/workspace/36-dashboard-bottom.png)

![The Open alerts tile in the KPI strip](screenshots/workspace/69-dashboard-open-alerts-tile.png)

![Health drivers by category beside Top fired drivers; the country breakdown is now full width](screenshots/workspace/70-dashboard-drivers-by-category.png)

**Export to PDF for QBRs and executive reviews.** Select **Export to PDF** (top right). Your browser's print dialog opens: choose **Save as PDF** as the destination (landscape is preset) and save. The PDF leaves out the sidebar, header bar and buttons, and adds a title block with the company name, the scope (for example *All accounts in the company* or the business unit), the number of accounts, the date and time generated and your name. The suggested file name is *Retentia-Dashboard-‹company›-‹date›*.

![Export to PDF: the print layout with title block and timestamp](screenshots/workspace/37-dashboard-pdf-preview.png)

> **Tip:** export right after the weekly refresh and attach the PDF to the meeting invite, so everyone reviews the same numbers.

## Part 5 — Reference Appendix

### 5.1 Field glossary

| Field / term | Meaning |
|---|---|
| Account | A customer organization tracked in Retentia; unique by name within your workspace |
| Account Name | Match key for imports; case-insensitive |
| Account Owner | The user responsible for the account (usually a CSM); drives visibility |
| Business Unit (internal) | One of **your own** teams, segments, regions or pods; one per account and per user. Units can be nested (parent → sub-unit) and carry an optional country and industry / sector |
| Sub-unit | An internal business unit under a parent unit; filters, grants and charts on the parent include it |
| Parent account | A top-level customer account with Child accounts linked under it (for example a customer's HQ) |
| Child account | A customer account linked under a Parent in the same workspace (a subsidiary, region or vertical) |
| Standalone account | A top-level account with no children |
| Child categorization | On a Parent: how its children are sliced (Geography, Region, Business Unit, Industry Vertical or custom) |
| Child segment / slice | On a Child: its slice value (Germany, North, Automobile …) |
| Exception CSM | A Child account's owner who differs from the Parent account's owner |
| Family roll-up | Combined ARR, health counts, overall health and earliest renewal of a Parent plus its visible children |
| Renewal Date | Contract renewal date; drives *Renewals ≤ 90d*, the Dashboard renewal pipeline and the Digest renewal list |
| Days to renewal (page header) | Calculated from Renewal Date each day |
| Designation | A user's job title as shown in the header bar (set on My profile or by a Client Admin) |
| Location / Country | A user's country, chosen from the built-in country list; shown as a two-letter badge in the header |
| Avatar | Your profile picture: an uploaded photo (JPG / PNG / WebP, ≤ 2 MB), one of six preset avatars, or your initials |
| ARR | Annual recurring revenue (Northstar metric, currency, Import / Admin only) |
| Product Adoption | Share of licensed users active (percentage, higher is better) |
| Client Attrition Risk | Modelled likelihood of churn (percentage, lower is better) |
| Executive Sponsor Sentiment | CSM judgement of the economic buyer: Champion, Supportive, Neutral, Concerned, Detractor |
| Days to Renewal (metric) | Days until renewal; follows the Renewal Date and counts down every day; typed or imported only for accounts without a renewal date; used by rules |
| Amber | The At-Risk status (40–69 by default); called *Yellow* in earlier releases |
| Open Escalations | Open P1/P2 escalations or executive complaints (lower is better) |
| Metric | Any signal in the Metric Registry; formats: percentage, number, currency, picklist, Yes/No |
| Direction | Whether higher or lower values are better |
| Import / Admin only | Field maintained by uploads or Client Admins |
| CSM & Manager updatable | Judgement field anyone with access to the account can update |
| Stale | A CSM-updatable field never set or not updated within the staleness window |
| Rule | Condition + points + optional flag, recommended action and alert setting |
| Score-drop rule | A rule that fires when the health score falls by X or more points within N days; no points, always raises an alert |
| Recommended action | A rule's advice to the account owner, shown when the rule fires |
| Metric category | Adoption, Operational, Engagement, Sentiment, Commercial or Other; groups health points by theme |
| Alert | An early warning on one account from one rule, with a status: Open, Acknowledged, Resolved or Suppressed |
| Alert severity | Red, Amber (the rule's flag) or Info (no flag) |
| Suppress | Hide an alert on purpose, with a reason and notes, until a date or until the rule stops firing |
| Flag | Amber or Red status forced by a rule regardless of score |
| Base score | Starting score before rules (default 100) |
| Health score | Base + points of fired rules, clamped to 0–100 |
| Status | The worse of score band and strongest flag: Green, Amber, Red, or Not scored |
| Score history | Entries recorded whenever an account's score or status changes |
| Top driver | The fired rule with the largest deduction |
| Worsened | Status is worse now than at the start of the reporting period |
| Reporting cadence | Digest look-back: daily (1 day), weekly (7), monthly (30) |
| Company Admin | User with full workspace access and admin pages |
| Leader | User with at least one direct report |
| Additional access | Extra business units or accounts granted to a user |
| Transfer | Moving a user's accounts and direct reports to another person; never deletes anyone |
| Delete user | Removing a person and their sign-in e-mail after a transfer, with a reason; a backup is taken first |
| Bulk reassignment | Ticking several accounts on Accounts and giving them one new owner |
| Temporary (one-time) password | A password given to you by an admin; it works once, then you choose your own |
| Required field | A field marked with a red * that must be filled in before saving |
| Super Admin (inspecting) | A Retentia platform team member acting in your workspace, always audited |

### 5.2 Health-score thresholds

| Item | Default | Configurable by | Effect |
|---|---|---|---|
| Base score | 100 | Client Admin | Starting point for every account |
| Green band | score ≥ 70 | Client Admin | Healthy |
| Amber band | 40 ≤ score < 70 | Client Admin | At-Risk |
| Red band | score < 40 | Client Admin (via Amber threshold) | Critical |
| Score range | 0 to 100 | Fixed | Raw scores outside are clamped |
| Amber flag | rule-specific | Client Admin | Status at least Amber |
| Red flag | rule-specific | Client Admin | Status Red |
| Renewal window | 90 days | Client Admin | Upcoming renewals on Overview and Digest |
| Urgent renewal highlight | ≤ 30 days | Fixed | Days shown in red in the Digest |
| Staleness window | 30 days | Client Admin | *Stale* badge and Digest section 4 |
| Idle session timeout | 10 minutes | Fixed | Sign-in required again |
| Import size limit | 50,000 rows per file | Fixed | Larger files are refused |
| Sign-in lockout | 5 wrong passwords → 15-minute pause | Fixed | Protects against password guessing |
| Text length | 200 characters for names, 2,000 for descriptions | Fixed | Longer text is refused with a message |
| Percentages / money | 0–100 % / 0 to 1 trillion | Fixed | Values outside are refused |
| Days to Renewal | Follows the Renewal date, recalculated daily (India time) | Fixed | Accounts without a renewal date keep the typed value |
| Score-drop rule | X = 1–100 points, N = 1–365 days | Client Admin | Starter rule: 20 points in 7 days, Red |
| Recommended action | up to 500 characters | Fixed | Longer text is refused |
| Alert notes | up to 2,000 characters; suppression up to 365 days ahead | Fixed | Longer text or later dates are refused |
| Alert check | at every scoring and once a day | Fixed | Alerts open and close on their own |

**Starter rules for new workspaces** (before any customization):

| Starter rule | Condition | Points | Flag |
|---|---|---|---|
| Renewal at risk | Days to Renewal ≤ 90 AND (Adoption < 50% OR Sentiment = At-Risk OR Detractor) | −30 | Red |
| Low adoption | Adoption < 40% | −20 | Amber |
| Negative sentiment | Customer Sentiment = At-Risk OR Detractor | −15 | none |
| NPS detractor territory | NPS < 0 | −10 | none |
| Multiple open escalations | Open Escalations ≥ 2 | −15 | Amber |
| No executive sponsor engagement | Executive Sponsor Engaged = No | −10 | none |
| Sharp health drop: 20+ points in 7 days | Score drop of 20 or more points within 7 days | 0 | Red |

Each starter rule comes with a recommended action, and the rules with a flag raise alerts.

### 5.3 FAQ and troubleshooting

**Why is an account at score 0?** Its deductions add up to more than 100. Vertex Freight Systems fires six rules totalling −115, so its raw score of −15 is clamped to 0. The account page shows *clamped from −15*.

**Why is an account Amber with a score of 80?** A rule with an Amber flag fired. Flags override the score band; read *Health score explained* to see which rule.

**An account is missing from my view.** You only see accounts you own, accounts owned by people below you, and accounts or units shared with you. Ask your Client Admin to check the owner and your reporting line, or to grant additional access.

**The import asks which row to keep.** The same account name appears more than once in your file. Choose the right row for each name (or skip it); Retentia never merges them for you.

**The import asks how dates are written.** Some dates such as `03/04/2027` could be 3 April or 4 March. Choose day-first (India, UK) or month-first (US) for that file.

**My import created a duplicate account.** The name in the file differs from the name in Retentia (for example *Vertex Freight* vs. *Vertex Freight Systems*). Delete the duplicate (Client Admin) and keep names consistent.

**Percentages came in as 0.34% instead of 34%.** The cells held 0.34 without percentage formatting. Format the column as % in Excel, or type 34.

**An import wiped values.** *Blank cells clear existing values* was ticked. Re-import the previous file to restore them, and leave the box unticked for routine refreshes.

**I cannot edit a field.** It is *Import / Admin only*; it changes through the next upload. Ask your Client Admin if the value is wrong.

**I was signed out while working.** Ten minutes passed without a click or save. Sign in again; anything you had saved is still there.

**Sign-in says it is paused for 15 minutes.** There were 5 wrong passwords for your e-mail. Wait 15 minutes, or ask your Client Admin to unlock you: **Users & Access** shows *Locked until* next to your name, and **Unlock sign-in** on your user page lifts it at once. If you have forgotten the password, a **Reset password** also unlocks you (you then choose a new one). A Client Admin who is locked out asks the platform Super Admin.

**Retentia asks me to choose a password even though I just signed in.** You signed in with a temporary password (new user or reset). Temporary passwords work once; choose your own to continue.

**Days to Renewal changed by itself.** It counts down every day from the account's Renewal date. Change the Renewal date if the contract moved.

**Can I undo a deleted user?** Not in the app. Retentia takes a backup before every deletion; ask your Retentia contact.

**The Digest says "new / no baseline".** The account had no score at the start of the reporting period, typically because it was created recently.

**An account shows "Not scored".** It has never been calculated. A Client Admin can select **Recalculate All Scores** on the Accounts page.

**Many accounts suddenly dropped.** Rules or thresholds were changed and everything was rescored. Check the Company Audit Log for configuration changes.

**I cannot add a user.** Either the seat limit is reached (*Seat limit reached (25/25)…*) or the e-mail is already in use. Disable leavers (only active users count) or ask your Retentia contact to raise your plan's seat limit.

**A new user cannot sign in.** Confirm they use the exact e-mail you entered, then use **Reset password** and share the new temporary password securely. If they typed a wrong password 5 times, Users & Access shows *Locked until …* next to them: open the user and select **Unlock sign-in** (a password reset unlocks them too).

**Where are e-mail or Slack alerts?** Alerts are in-app (the **Alerts** page, section 3.8) in this edition; they are not e-mailed. The Digest & Action Report is in-app and exportable: use **Export .xlsx** or **Export .csv** to share it.

**An alert disappeared from the list.** It closed by itself because its rule stopped firing (*Cleared automatically*), or someone resolved or suppressed it. Set the status filter to *All* to see it and who closed it.

**I resolved an alert and it came back.** The rule fired again later, so a new alert opened. Fix the cause, change the rule, or suppress the alert with a reason.

**My score-drop rule does not fire.** Retentia needs older scores to compare with: an account scored for the first time has no history yet. The drop is measured from the highest score in the last N days, so a slow slide of a few points a week may never reach X.

**There are no alerts after the update.** Alerts are worked out on your workspace's first visit after the update and then once a day. Check that your rules have *Raise an alert* ticked (Health Rules shows **& alert**).

**Can CSMs see each other's accounts?** Not by default. Use *Additional access* for cover, peer backup or pod collaboration.

**Where did "Yellow" go?** It is now called **Amber**. Same band, same rules and same history; links with `status=yellow` still work.

**My photo upload was refused.** Only JPG, PNG or WebP images up to 2 MB are accepted, and the file must really be an image (a renamed document is rejected). Resize or re-save the picture and try again, or pick a preset avatar.

**The Dashboard PDF has the sidebar or is cut off.** Use the **Export to PDF** button rather than the browser menu, choose *Save as PDF*, and keep *Background graphics* ticked so the chart colours print.

**I cannot pick a unit as the parent.** The list leaves out the unit itself and its own sub-units, because a unit cannot sit under itself.

**Should I use a business unit or a Parent account for a customer's country offices?** A Parent account. Internal business units describe your own teams; customer subsidiaries are Child accounts under the customer's Parent account (section 2.6).

**I cannot make an account a Child.** It already has children (it is a Parent), or the parent you want is itself a Child. Families are two levels deep. Move or unlink the children first, or link to the top-level Parent.

**A Parent's family roll-up says "more outside your view (not counted)".** Some children are owned by people outside your reporting line and you do not own the Parent. Only accounts you can see are counted.

**Changing the Parent's CSM did not move one child.** That child had a different (exception) CSM, which Retentia leaves alone. Change it on the child itself if needed.

### 5.4 What changed in edition 1.3 (16–17 December 2026)

| Change | What it means for you | Section |
|---|---|---|
| Temporary passwords work once | At your first sign-in, and after every reset, you choose your own password before anything else opens | 1.1 |
| Sign-in lockout | 5 wrong passwords pause sign-in for that e-mail for 15 minutes; every sign-in is audited | 1.1 |
| Old published passwords refused | Passwords printed in earlier guides can no longer be used | 1.2 |
| Red * on required fields | Every form shows what must be filled in | About this guide |
| Filters apply on their own | No Filter button: pick a value or type and the list updates; **Clear** resets | 3.4 |
| Reassign several accounts at once | Tick accounts on Accounts, pick the new owner, **Reassign** | 2.2 |
| Transfer vs. Delete user | Transfer moves a book and never deletes; Delete needs a transfer first, a reason and a typed confirmation, and takes a backup | 2.2 |
| Duplicate names in an import | Shown in the preview; you choose the row, nothing is merged | 2.4 |
| Date order in an import | Ambiguous dates such as 03/04/2027 are asked about, never guessed | 2.4 |
| Number checks | Percentages 0–100, money never negative, Indian and international separators accepted, ambiguous numbers refused; a row with a bad value is skipped as a whole | 2.4 |
| India-time calendar dates | Renewal dates are saved as the exact day; "today" is the India calendar day | 3.7 |
| Days to Renewal counts down daily | It follows the Renewal date automatically and cannot be typed over while there is one; typed only for accounts without a date | 3.7 |
| Unlock sign-in | Users & Access shows *Locked until …*; **Unlock sign-in** (or a password reset) lifts a lock at once; the lock message now says who can unlock you | 1.1, 2.2 |
| Faster for everyone | Large imports and rescoring no longer slow other users down; one import per workspace at a time | 2.3, 2.4 |

### 5.5 What changed in edition 1.4 (17 December 2026)

| Change | What it means for you | Section |
|---|---|---|
| Recommended action on each rule | Rules can carry advice for the account owner; it shows in *Health score explained*, on alerts and in the Digest and its exports | 2.3, 3.2, 3.3 |
| Metric categories | Every metric has a category; the account page shows *Drivers by category* and the Dashboard a *Health drivers by category* chart | 2.3, 3.2, 4.6 |
| Alerts | A new **Alerts** page with a badge: rules can raise alerts that are acknowledged, resolved (with a type and notes), suppressed (with a reason, notes and an optional end date) or reopened; alerts close by themselves when the rule stops firing | 3.8 |
| Alerts everywhere you work | Account page *Alerts* section, Dashboard *Open alerts* tile, Digest section 2 and the *Open Alerts* export sheet | 3.3, 3.8, 4.6 |
| Score-drop (trend) rules | *Alert when health drops by X points within N days*; no points, always an alert, optional flag | 2.3 |
| Digest sections renumbered | 1 Red / Amber and score drops, **2 Open alerts**, 3 Upcoming renewals, 4 Stale manual fields | 3.3 |
| Amber wording in the rule builder | The rule summary line now says *Flag Amber* (it said *Yellow*) | 2.3 |
