// Module 5 · Import Excel / CSV: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
// The numbers quoted match the Acme Cloud Corp sample data after importing
// sample-data/acme-historical-accounts-import.csv into the scratch copy made by prepare-scratch-db.cjs
// (15 rows: 8 new accounts, 7 existing ones updated; 15 accounts afterwards: 7 Green, 3 Amber, 5 Red).
//
// How the product handles history (and what the narration says): the importer keeps ONE row per account and one
// current value per metric. History travels as columns (revenue a year ago, adoption six months ago, renewals
// completed, years as customer), stored on each account. Retentia does not replay a spreadsheet's past as past
// scores: score history starts when the import scores the accounts, and grows from there.

export const MODULE = { number: 5, title: "Import Excel / CSV" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Navigating to Import Excel / CSV & Downloading the Template",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll bring customer data in from a spreadsheet, using Import Excel / CSV. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin, because importing is a Company Admin task. " +
        "Daniel types his work email and his password, and selects Sign in.",
      open:
        "In the left-hand menu, under Company Admin, Daniel selects Import Excel / CSV.",
      layout:
        "This is the fastest way to get started, with no complex integrations to set up. " +
        "Teams can bring in their current customer records, together with the history they've kept for years, straight from the spreadsheets they already use. " +
        "The page works in three simple steps: choose a file, match its columns, and import.",
      template:
        "Not sure how to lay out your file? Daniel selects Download .xlsx Template. " +
        "Retentia hands over an Excel file with every column it understands, a guide sheet that explains each one, and a list of the people who can own an account.",
      preview:
        "Here's the spreadsheet we'll bring in, laid out just like the template. It has fifteen customers, one row for each. " +
        "The first columns describe the account: its owner, its team, its renewal date, and, for a larger customer, its parent account.",
      today:
        "Next come today's numbers: how much of the product the customer uses, their survey score, open escalations, and how the relationship feels.",
      history:
        "And the last columns carry the history: annual revenue today and a year ago, product use six months ago, how many renewals each customer has completed, and how many years they've been a customer. " +
        "The final column holds free-text notes.",
    },
  },
  {
    id: "scene-2",
    title: "Uploading the File, Checking the Match & Importing",
    card: "Preparing & Uploading Historical Spreadsheet Data",
    beats: {
      choose:
        "Back on the import page, Daniel selects Choose File, picks the spreadsheet, and opens it.",
      read:
        "Retentia reads it straight away: fifteen rows of data, and eighteen columns.",
      mapping:
        "Step two matches every column in the file to a field in Retentia. Each one has been matched automatically, by its name: " +
        "the account details first, then the parent account and its segment, then each of today's numbers, and each of the history columns.",
      samples:
        "Next to each column are a few sample values from the file, so you can check at a glance that nothing has been mixed up.",
      ignore:
        "The notes column is free text that the health score doesn't need, so it's set to Ignore. If you wanted to keep it, New metric would turn it into a new field on the spot.",
      people:
        "Below that, the owners in the file are matched to real people by their email: Aisha Patel, Marcus Webb, and Reb Dol. " +
        "And each team name is matched to one of Acme's business units. Anything that didn't match would be outlined in amber, so it can be fixed before a single row is saved. Here, everything matches.",
      blanks:
        "Blank cells are skipped by default, so an empty cell never wipes out a value that's already there.",
      import:
        "Step three explains what happens next. Accounts are matched by name, so existing ones are updated and new ones are created, and a row that names a parent account becomes one of its child accounts. " +
        "Daniel selects Import fifteen rows.",
      result:
        "And it's done, in about a second. Eight accounts created, seven updated, and zero issues. " +
        "Retentia checks every value in every row as it saves it. A date that isn't a date, or a sentiment that isn't on the list, would be listed right here by row number, and the rest of the file would still go in.",
    },
  },
  {
    id: "scene-3",
    title: "Watching the Imported Data Reflect Across Overview, Dashboard & Accounts",
    card: "How Configuration Turns Historical Data Into Live Health Scores",
    beats: {
      rules:
        "So what happened to the health scores? The moment the import finished, Retentia scored every account it touched, using the Health Rules that Acme has set up here. " +
        "Every account starts at one hundred points. Each rule that applies takes points away, and some rules can flag an account Amber or Red on their own. " +
        "Seventy or more is Green, forty or more is Amber, and anything lower is Red.",
      fires:
        "For example, Renewal at risk applies when a renewal is less than ninety days away, and product use is low or the relationship is strained. Right now it applies to five accounts.",
      overview:
        "Daniel opens the Overview. Acme now has fifteen accounts in view. Seven are Green, three are Amber, and five are Red. " +
        "Six renewals fall within the next ninety days, and five of them are at risk.",
      risks:
        "Top risks now includes two of the new customers: Harborview Hotels, which renews on the twentieth of January, and Northwind Retail Germany, which renews at the end of February. " +
        "Each one shows the rule that put it there.",
      dashboard:
        "Next, the Dashboard. Because the file brought in annual revenue, the money figures switch on across the page. " +
        "Two point one million dollars of yearly revenue sits on Red or Amber accounts that renew within ninety days, out of six point six million in total.",
      charts:
        "The health chart shows how that revenue splits between Green, Amber and Red, and the renewal pipeline shows how soon each of those renewals is due.",
      trend:
        "One thing worth knowing: the history in a spreadsheet is kept as values on each account. It isn't replayed as old scores. " +
        "Retentia's own score history starts today, so this trend line will fill in week by week from here.",
      families:
        "And because the file named a parent account, Northwind Retail Group now appears as a customer family: one parent and two child accounts, with two million dollars of combined revenue.",
      accounts:
        "Finally, the Accounts list. Every imported customer is here, with its health, its owner, its renewal date, and every column from the file, including the history, ready to search, filter and sort.",
    },
  },
  {
    id: "scene-4",
    title: "Inspecting a Newly Imported Account & the Audit Trail",
    card: "Ready for Immediate Action Across Your Team",
    beats: {
      open:
        "Let's open one of the new accounts: Harborview Hotels.",
      explain:
        "Its score is explained rule by rule. Starting from one hundred, four rules apply: renewal at risk, low product use, a strained relationship, and a negative survey score. " +
        "That leaves twenty-five, which is Red.",
      history:
        "Further down, the history from the spreadsheet tells the story behind that number. " +
        "Product use is thirty-eight percent today, down from sixty-one percent six months ago. Yearly revenue has fallen from seven hundred and twenty thousand dollars to six hundred and twenty thousand. " +
        "And this is a five-year customer, with four renewals behind it, so it's well worth saving.",
      source:
        "Every value is marked as coming from the import, with the date and time it arrived.",
      accountlog:
        "At the bottom, the account's own audit log records exactly what the import set, from which file, and who ran it.",
      audit:
        "And in the Company Audit Log, the import is recorded as a whole: the file name, fifteen rows, eight created, seven updated, and zero errors, followed by one entry for every account it changed.",
      wrap:
        "That's Import Excel / CSV. In just a few minutes, years of spreadsheet history become a live, auditable early-warning view, scored by your own rules, " +
        "so every manager has clear priorities from day one.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only (the written script keeps the real words). */
export const ttsText = (s) =>
  s.replace(/\bAcme\b/g, "Ack-mee")
    .replace(/Import Excel \/ CSV/g, "Import Excel or C S V")
    .replace(/Download \.xlsx Template/g, "Download, dot X L S X Template");
