// Company Audit Log module: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
//
// What the narration describes is what the code does (app/w/admin/audit/page.tsx, components/audit-table.tsx,
// lib/audit.ts, the audit() calls in app/actions/*.ts, app/w/accounts/[id]/page.tsx, components/inline-metric.tsx):
//   - Company Admin only page; one search box and one table of the latest 500 company entries, newest first;
//   - columns When, Actor (the user's email, plus an amber "Super Admin (inspecting)" tag when the platform owner acted
//     inside the workspace), Account (a link when the entry is about one account, else a dash), Action (a short code
//     such as account.metric.update) and Details (what changed, written out; passwords are never written down);
//   - Search looks in the action, the details and the user's email (not the account column), and the page shows the
//     matches; an empty search shows everything again. There are no other filters, no date range, no paging beyond the
//     latest 500, no export, and no detail view: the full details are in the row itself. Entries cannot be edited or
//     deleted from the app;
//   - every change made through the app writes an entry: users, access, roles and business units, metrics, health rules,
//     Scoring & Schedule, accounts, imports, metric updates (with the optional note), recalculations, your own profile and
//     password. Sign-ins and page views are not recorded;
//   - each account page ends with an "Account audit log": the same entries, for that one account only.
// The entries described match the Acme Cloud Corp sample data in the scratch copy made by prepare-scratch-db.cjs.

export const MODULE = { number: Number(process.env.MODULE_NUMBER || 11), title: "Company Audit Log" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Signing In & Opening the Log",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll look at the Company Audit Log: the page that keeps a written record of every change made in your company's workspace, who made it, and when. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin, because only Company Admins can open the audit log. " +
        "Daniel types his work email and his password, and selects Sign in.",
      open:
        "In the left-hand menu, under Company Admin, Daniel selects Company Audit Log. It's the last page in the menu.",
      header:
        "The line under the title says what is kept here: changes to users, settings, accounts and metrics in this workspace. The page shows the latest five hundred entries.",
      layout:
        "There's a search box at the top, and below it, one table. Each row is one change, with the newest at the top.",
    },
  },
  {
    id: "scene-2",
    title: "Reading an Entry",
    card: "Reading an Entry",
    beats: {
      columns:
        "Every row answers the same questions. When the change was made. Who made it, shown by their email address. Which customer account it was about, if any. " +
        "A short name for the action. And the details of what changed.",
      top:
        "The top row is Daniel himself: he changed his own profile picture. Below it, he gave the new team member Reb Dol access to the Small-Medium business unit.",
      account:
        "When a change is about one customer account, its name appears in the Account column as a link. Here, Daniel created a new account, Media Scale, and the details list every starting value he entered.",
      admin:
        "Further down, you can see Daniel recalculating all scores, adding a user, a role and a business unit, and changing his own password. " +
        "The log only says that the password was changed. The password itself is never written down.",
      super:
        "Some rows carry an amber tag: Super Admin, inspecting. These are changes the platform owner made while looking inside Acme's workspace, such as resetting Marcus Webb's password, so even their work is on the record.",
      imports:
        "And here is the original data import: one entry for the whole file, then one entry for each account it created, listing every value that came in.",
    },
  },
  {
    id: "scene-3",
    title: "Searching the Log",
    card: "Searching the Log",
    beats: {
      box:
        "With hundreds of entries, the search box helps you find what you need. It looks in the action, the details, and the user's email address.",
      password:
        "Daniel types the word password, and selects Search.",
      passwordResult:
        "Three entries are left: Daniel and Marcus each changing their own password, and the platform owner resetting Marcus's.",
      superadmin:
        "Now Daniel searches for superadmin, part of the platform owner's email address.",
      superResult:
        "Every remaining row is a change the platform owner made inside Acme's workspace, each with the amber tag.",
      clear:
        "To see everything again, Daniel clears the box, and selects Search.",
    },
  },
  {
    id: "scene-4",
    title: "Watching a Change Appear",
    card: "Watching a Change Appear",
    beats: {
      go:
        "Now let's see a new entry arrive. Daniel opens Accounts, and selects Polaris Media.",
      field:
        "Customer Sentiment is a hand-entered field. Polaris Media is marked as an Advocate, and Daniel selects update next to it.",
      pick:
        "After a quarterly review call, Daniel changes the sentiment to Positive.",
      note:
        "The note box says it's kept in the audit log, so he adds a short reason: the customer is happy, but asked about pricing. Then he selects Save.",
      saved:
        "Retentia confirms the update. Positive doesn't trigger any health rule, so Polaris Media stays Green at one hundred.",
      back:
        "Daniel goes back to the Company Audit Log.",
      entry:
        "The change is already at the top. Daniel is the actor, Polaris Media is the account, the action is a metric update, and the details show Advocate changing to Positive, followed by his note.",
    },
  },
  {
    id: "scene-5",
    title: "Following One Account's History",
    card: "Following One Account's History",
    beats: {
      link:
        "The account name is a link. Daniel selects Polaris Media to follow it.",
      section:
        "At the bottom of every account page is the Account audit log: the same entries, for this one account only. Today's change sits above the original import.",
      undo:
        "This was only a demonstration, so Daniel puts things back the same way. He selects update next to Customer Sentiment, chooses Advocate again, " +
        "types a short note saying why, and selects Save. Retentia confirms the update.",
      undoEntry:
        "Putting a value back is a change too, so it gets its own entry straight away. Nothing is ever overwritten or removed.",
      log:
        "Back in the Company Audit Log, both of today's changes are at the top, in the order they happened.",
      wrap:
        "That's the Company Audit Log. Every change made in Retentia, by your team or by the platform owner, is written down with who, when, which account, and exactly what changed. " +
        "The log is read-only, so no one can edit or delete an entry. It records changes, not sign-ins or page views, and in this version there is one search box, with no date filters or export.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only (the written script keeps the real words). */
export const ttsText = (s) =>
  s.replace(/\bAcme\b/g, "Ack-mee")
    .replace(/\bsuperadmin\b/g, "super admin")
    .replace(/\bCSMs\b/g, "C S M's")
    .replace(/\bCSM\b/g, "C S M")
    .replace(/\bCS\b/g, "C S")
    .replace(/\bCXO\b/g, "C X O")
    .replace(/\bNPS\b/g, "N P S")
    .replace(/\bCSV\b/g, "C S V")
    .replace(/ \/ /g, " or ")
    .replace(/ & /g, " and ");
