// Scoring & Schedule module: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
//
// What the narration describes is what the code does (app/w/admin/settings/page.tsx,
// app/actions/config.ts (updateCompanySettingsAction), lib/scoring.ts, lib/digest.ts, app/w/digest/page.tsx,
// app/w/page.tsx, app/w/accounts/page.tsx, app/w/accounts/[id]/page.tsx):
//   - one form, two boxes, one "Save & recalculate" button; the subtitle shows the company, plan and seats
//     ("managed by the platform owner", read-only here);
//   - Starting base score / Green at or above / Amber at or above (else Red) feed lib/scoring.ts: every account starts at
//     the base, rules add or deduct, the score band is Green >= green_min, Amber >= yellow_min, else Red, and a rule flag
//     can only make the status worse;
//   - saving checks every number (base and bands 0 to 1000, renewal window 1 to 730, stale 1 to 365) and refuses an Amber
//     line above the Green line; a good save writes "settings.update" to the Company Audit Log and recalculates every
//     account in the company at once ("Settings saved. Scores recalculated.");
//   - Reporting cadence (Daily / Weekly / Monthly) is the comparison window of the in-app Digest & Action Report
//     (1, 7 or 30 days back, lib/digest.ts); it does not send or run anything on a timer (Phase 1: no email or Slack,
//     no background scheduler, no run history: scores are recalculated when data, metrics, rules or settings change,
//     or on Recalculate All Scores);
//   - Upcoming renewal window: the Digest's renewals list, the Overview "Renewals" tile and the Accounts renewal filter;
//     health rules keep their own day counts;
//   - Manual field is stale after: hand-entered (CSM & Manager updatable) fields older than this are listed in the Digest
//     and marked on the account page.
// Numbers match the Acme Cloud Corp sample data in the scratch copy made by prepare-scratch-db.cjs
// (Weekly, base 100, Green >= 70, Amber >= 40, renewals 90 days, stale after 30 days; Lumen Edu Group 70 Red with
// Renewal at risk -30 and Flag Red; Granite Peak Bank, Polaris Media and Tidewater Energy 100 Green; renewals in 28, 43,
// 68 and 148 days; sample score history from 12 Dec 2026).

export const MODULE = { number: Number(process.env.MODULE_NUMBER || 10), title: "Scoring & Schedule" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Signing In & Reading the Page",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll look at Scoring & Schedule: the page that sets where every health score starts, where the Green, Amber and Red lines sit, and the time windows behind your Digest & Action Report. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin, because Scoring & Schedule is a Company Admin page. " +
        "Daniel types his work email and his password, and selects Sign in.",
      open:
        "In the left-hand menu, under Company Admin, Daniel selects Scoring & Schedule. It sits right below Health Rules, because the two work together.",
      header:
        "Under the title, you can see the company, its plan, and its number of seats. Those are managed by the platform owner, so here they're for reference only.",
      layout:
        "The page has two boxes. The first, Digest & Action Report schedule, holds the time windows for your report. " +
        "The second, Score bands, holds the numbers every health score is built on. One button at the bottom, Save & recalculate, saves both boxes together.",
      honest:
        "One thing to know up front: nothing here runs on a timer in the background. Retentia recalculates scores the moment something changes, such as an import, an updated metric, a rule, or these settings. " +
        "And as the note in the first box says, in this version the report lives inside the app: nothing is emailed or sent to Slack yet.",
    },
  },
  {
    id: "scene-2",
    title: "Setting the Score Bands",
    card: "Setting the Score Bands",
    beats: {
      base:
        "Let's start with Score bands. Starting base score is where every account begins, before any rule adds or takes away points. Acme uses one hundred.",
      bands:
        "Green at or above is the line for a healthy customer, seventy here. Amber at or above is the line for a customer to watch, forty here. Anything below that is Red. " +
        "These are the same numbers you saw at the top of the Health Rules page.",
      check:
        "Retentia checks the numbers before it saves them. Watch what happens if Daniel sets Amber to eighty, above the Green line, and selects Save & recalculate.",
      error:
        "The save is refused, with a clear message: the Amber line must be at or below the Green line. Nothing is saved, and the boxes go back to the saved values.",
      change:
        "Now a real change. Acme decides that a brand-new customer shouldn't start with a perfect score, so Daniel sets the starting base score to ninety.",
      save:
        "He selects Save & recalculate. Retentia saves the settings, and recalculates every account's score straight away.",
      audit:
        "Each save is also recorded in the Company Audit Log, with the new values and who made the change.",
    },
  },
  {
    id: "scene-3",
    title: "Seeing the Effect on Scores",
    card: "Seeing the Effect on Scores",
    beats: {
      list:
        "So what changed? Daniel opens Accounts. Every account now starts ten points lower. Granite Peak Bank, Polaris Media and Tidewater Energy are at ninety, and still Green.",
      others:
        "Media Scale is down to seventy, and Lumen Edu Group to sixty. The two accounts already at zero can't go any lower.",
      open:
        "Daniel selects Lumen Edu Group to see the working.",
      explain:
        "Health score explained now starts at ninety. One rule fired, Renewal at risk, taking away thirty points. That leaves a final score of sixty.",
      band:
        "The line underneath uses the score bands from Scoring & Schedule. Sixty is below the Green line of seventy, so the score band is Amber. " +
        "But the rule's Red flag outranks the band, so the status stays Red.",
      history:
        "Score history has a new entry for today, from seventy down to sixty, because a score change is always kept.",
    },
  },
  {
    id: "scene-4",
    title: "The Report Schedule & Time Windows",
    card: "The Report Schedule & Time Windows",
    beats: {
      back:
        "Now the first box. Daniel goes back to Scoring & Schedule.",
      cadence:
        "Reporting cadence can be Daily, Weekly or Monthly. It doesn't send anything on a timer. " +
        "It sets how far back the Digest & Action Report looks when it compares scores: one day, seven days, or thirty days. Daniel chooses Daily.",
      renewal:
        "Upcoming renewal window decides how many days ahead counts as an upcoming renewal, in the Digest, on the Overview page, and in the Accounts filter. " +
        "Health rules keep their own number of days. Daniel changes it from ninety to one hundred and eighty.",
      stale:
        "Manual field is stale after marks a hand-entered field as out of date when nobody has updated it for this many days. Acme keeps thirty.",
      save:
        "Daniel selects Save & recalculate, and the settings are saved. Reloading the page shows the new values: Daily, and one hundred and eighty days.",
      digest:
        "Daniel opens Digest & Action Report. The top line now says Daily report, with changes since this time yesterday.",
      drops:
        "Because every score just moved down by ten, the first table shows each account's score now, its score at the start of the day, and the change. " +
        "Media Scale shows no baseline, because it has no score from a day ago to compare with.",
      renewals:
        "The renewals box now looks one hundred and eighty days ahead, so Tidewater Energy, renewing in about five months, joins the list: four renewals instead of three.",
      fresh:
        "The third section lists hand-entered fields not updated in thirty days. Acme's sample data is fresh, so it's empty.",
      restore:
        "Finally, Daniel puts Acme's settings back: Weekly, ninety days, and a starting score of one hundred. He saves again, and every score returns to where it started. After a reload, the page shows the original settings.",
      wrap:
        "That's Scoring & Schedule. The score bands set where every score starts and where Green, Amber and Red begin, and the schedule sets the time windows of your Digest. " +
        "Every save recalculates all scores at once, and is recorded in the Company Audit Log, the next page in the menu.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only (the written script keeps the real words). */
export const ttsText = (s) =>
  s.replace(/\bAcme\b/g, "Ack-mee")
    .replace(/\bCSMs\b/g, "C S M's")
    .replace(/\bCSM\b/g, "C S M")
    .replace(/\bCS\b/g, "C S")
    .replace(/\bCXO\b/g, "C X O")
    .replace(/\bNPS\b/g, "N P S")
    .replace(/\bCSV\b/g, "C S V")
    .replace(/ \/ /g, " or ")
    .replace(/ & /g, " and ");
