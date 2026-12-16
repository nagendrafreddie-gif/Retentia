// Accounts module: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
//
// What the narration describes is what the code does (app/w/accounts/page.tsx, app/w/accounts/[id]/page.tsx,
// components/account-modal.tsx, components/inline-metric.tsx, app/actions/accounts.ts, lib/queries.ts, lib/hierarchy.ts,
// lib/scoring.ts, app/api/accounts/export/route.ts):
//   - the list shows every account the user may see, riskiest first (Red, Amber, Green, then lowest score), with Health,
//     Owner, Internal unit, Renewal and one column per metric; the subtitle counts the rows and names the active filters;
//   - one filter bar: name search, status, owner, hierarchy type, parent family (once a family exists), internal unit
//     (rolls up sub-units), renewal window (30 / 60 / 90 days and the company's own window) and owner role; Filter applies,
//     Clear resets. Export .xlsx downloads exactly the rows in view, with every metric and the hierarchy columns;
//   - the account page: owner, unit and renewal (with days left), Health score explained (starting score, every rule that
//     fired with its points, flag and IF reason, final score, score band, rule flag and resulting status), Score history,
//     the Metrics table (value, type, who may update it, last updated and by whom or via import, a Stale tag on hand-entered
//     fields not refreshed within the company's stale window) and the Account audit log;
//   - "update" next to a metric changes one value with an optional note; the score is recalculated at once and the change
//     is logged. Company Admins and people leaders may edit and create accounts; others get "Update fields" for the
//     fields they may change. Delete is Company Admin only and needs a second click;
//   - customer hierarchy: two levels. A Child points at a top-level account; the Child's CSM defaults to the Parent's
//     and may be overridden (an "Exception CSM"). A Parent may say how its children are categorized (e.g. Geography).
//     The Parent's page shows the family roll-up (combined ARR, ARR-weighted family health and counts, earliest renewal,
//     child CSMs) and a child table sliced by segment or health. Changing a Parent's CSM can carry along the children that
//     shared the old CSM; exception CSMs are left alone;
//   - Recalculate All Scores re-scores every account in the company.
// The data matches the Acme Cloud Corp sample in the scratch copy made by prepare-scratch-db.cjs.

export const MODULE = { number: Number(process.env.MODULE_NUMBER || 3), title: "Accounts" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Signing In & the Accounts List",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll explore Accounts: the page where you find every customer, see how healthy each one is, and keep their details up to date. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin at Acme. Daniel types his work email and his password, and selects Sign in.",
      open:
        "In the left-hand menu, Daniel selects Accounts.",
      header:
        "The line under the title counts the accounts Daniel can see: seven. Company Admins see every account. Other team members see their own accounts, their team's accounts, and any they've been given access to.",
      buttons:
        "At the top right are three buttons: Export, Recalculate All Scores, and New account. We'll use each of them in this module.",
      table:
        "Each row is one customer account. You can see its health, its owner, the internal team it belongs to, and its renewal date. " +
        "After that comes one column for every health metric your company tracks, such as Adoption, N P S, and Customer Sentiment.",
      order:
        "The list is always sorted by risk. Red accounts come first, then Amber, then Green, and within each colour the lowest score is at the top. So the customers who need attention are never buried.",
    },
  },
  {
    id: "scene-2",
    title: "Finding the Right Accounts",
    card: "Finding the Right Accounts",
    beats: {
      bar:
        "Above the table is one filter bar. You can search by name, and narrow the list by health status, owner, hierarchy type, internal team, renewal date, and the owner's role.",
      search:
        "Daniel types media in the search box, and selects Filter.",
      searchResult:
        "Two accounts have media in their name. The line under the title now says two accounts. Daniel selects Clear to start again.",
      combo:
        "Filters can be combined. Daniel chooses Red as the status, and Aisha Patel as the owner, then selects Filter.",
      comboResult:
        "These are Aisha's two Red accounts: the customers she should look at first.",
      export:
        "Export downloads exactly the rows you are looking at, as an Excel file, with every metric included. Daniel selects Export, and the file arrives straight away.",
      renewal:
        "Daniel clears the filters again, and chooses Renewing within thirty days.",
      renewalResult:
        "Only Redwood Clinics renews in the next thirty days, and it's Red. That's a renewal to act on this week. Daniel selects Clear to see all seven again.",
    },
  },
  {
    id: "scene-3",
    title: "Reading an Account's Health Score",
    card: "Reading an Account's Health Score",
    beats: {
      open:
        "Daniel selects Lumen Edu Group to open its account record.",
      header:
        "Under the name you can see the owner, the internal team, and the renewal date, with the number of days left.",
      explained:
        "The Health score explained panel shows exactly how the score was worked out, so there's no guesswork. Every account starts at one hundred points.",
      rule:
        "Then every health rule that applies is listed with its points. Here, one rule fired: renewal at risk, minus thirty points. The line below it shows the exact reason: the renewal is within ninety days, and adoption is under fifty percent.",
      final:
        "That leaves a final score of seventy. Seventy is still in the Green band, but this rule also raises a Red flag, and a flag always wins. So the account's status is Red.",
      history:
        "On the right, Score history shows how the account has moved over the past weeks: Green at one hundred, then eighty-five, and now Red at seventy.",
      metrics:
        "Below that is every metric for this account: its value, its type, who is allowed to change it, and when it was last updated. These values came in through a data import.",
      who:
        "Some fields can be updated by the account's own team, such as Customer Sentiment. Others, such as Adoption, come from imports and can only be changed by a Company Admin. If a hand-entered field isn't refreshed for a while, it gets an amber Stale tag.",
    },
  },
  {
    id: "scene-4",
    title: "Updating an Account",
    card: "Updating an Account",
    beats: {
      intro:
        "Let's update a value and watch the score respond. Lumen has just finished a round of training, and adoption has gone up. Daniel selects update next to Adoption.",
      value:
        "He replaces forty-four with fifty-five.",
      note:
        "The note box is optional, and it's kept in the audit log. Daniel writes: training sessions completed. Then he selects Save.",
      saved:
        "Retentia confirms the update, and recalculates the score straight away.",
      result:
        "Adoption is now above fifty percent, so the renewal rule no longer applies. No rules fired, and Lumen Edu Group is back to Green, at one hundred.",
      historyNew:
        "Score history has a new line at the top for today's change.",
      audit:
        "And at the bottom of the page, the Account audit log records who changed what, when, and why, including Daniel's note.",
    },
  },
  {
    id: "scene-5",
    title: "Building a Customer Family",
    card: "Building a Customer Family",
    beats: {
      intro:
        "Many customers are groups, with a head office and regional offices that each sign their own contract. Retentia handles this with Parent and Child accounts. " +
        "Polaris Media's head office already has an account. Let's add two of its regional offices.",
      parent:
        "First, Daniel opens Polaris Media and selects Edit account. In the Customer account hierarchy section, he types Geography as the way its child accounts are grouped. Then he selects Save.",
      parentSaved:
        "Saved. Daniel closes the form and goes back to Accounts, then selects New account.",
      name:
        "He types the name: Polaris Media Germany.",
      child:
        "Under Customer account hierarchy, he chooses Child account, and picks Polaris Media as the parent.",
      inherit:
        "Notice the owner. Retentia has filled in Aisha Patel automatically, because she looks after the parent account. A child account starts with the parent's owner.",
      segment:
        "For the segment, he types Germany. He sets the internal team to Mid-Market, and picks a renewal date. Days to Renewal is filled in for him.",
      values:
        "Then he enters the first health values: adoption at thirty-five percent, Positive sentiment, an engaged executive sponsor, and annual recurring revenue of one hundred and twenty thousand dollars. He selects Save.",
      created:
        "The new account opens. The banner at the top says it's part of Polaris Media, in the Germany segment. Adoption under forty triggers the low adoption rule, so it starts Amber, at eighty.",
      second:
        "Daniel adds the UK office the same way. He selects New account, types Polaris Media UK, makes it a child of Polaris Media, and types United Kingdom as its segment.",
      exception:
        "This time he changes the owner to Reb Dol, a team member based in the UK. Retentia points out that this is an exception: the owner differs from the parent's, and Aisha will still see this account.",
      secondValues:
        "He sets the internal team and a renewal date, then the first values: adoption at seventy-two percent, Positive sentiment, and annual recurring revenue of eighty-five thousand dollars. Then he selects Save.",
      secondCreated:
        "The new account's banner carries an Exception CSM tag, so the different owner is never missed.",
    },
  },
  {
    id: "scene-6",
    title: "Viewing the Family Roll-Up",
    card: "Viewing the Family Roll-Up",
    beats: {
      open:
        "Daniel selects Polaris Media in the banner to open the parent account.",
      tiles:
        "A parent account has a Family Roll-Up section. It adds up the whole family: Polaris Media plus its two offices.",
      arr:
        "Combined annual recurring revenue is five hundred and fifteen thousand dollars, split between the head office and its children.",
      health:
        "Family health is weighted by revenue, so bigger contracts count for more: Green at ninety-five, with two Green accounts and one Amber.",
      renewal:
        "The earliest family renewal is the UK office, and the last tile lists every owner across the family.",
      slices:
        "Below the tiles, the child accounts can be sliced by segment, or by health. Daniel selects United Kingdom, then All, and then Amber, which shows the German office that needs help with adoption.",
      list:
        "Back on the Accounts list, the family is easy to spot. Polaris Media carries a Parent tag with its number of children, and each child sits right under it, showing its segment and any exception owner.",
      hier:
        "The hierarchy filter can show just Parent accounts, Child accounts, or standalone ones. Daniel chooses Child accounts.",
      family:
        "And now that a family exists, a Parent family filter appears too. Daniel clears the filters, chooses the Polaris Media family, and selects Filter.",
      rollup:
        "Finally, Show Family Roll-Up adds a column with each family's combined revenue and its count of Green, Amber, and Red accounts. Each account is still counted only once in the totals.",
    },
  },
  {
    id: "scene-7",
    title: "Handing Over & Housekeeping",
    card: "Handing Over & Housekeeping",
    beats: {
      handover:
        "Accounts change hands. Aisha is moving to a new team, so Daniel hands the Polaris Media family to Marcus Webb. He opens Polaris Media and selects Edit account.",
      owner:
        "He changes the owner to Marcus Webb.",
      cascade:
        "A new tick box appears: also update the child accounts that share the old owner. Children with a different, exception owner are left alone. Daniel keeps it ticked, and selects Save.",
      cascadeResult:
        "Two changes are saved. Daniel closes the form. In the child table, the German office has moved to Marcus with its parent, while the UK office stays with Reb Dol.",
      recalc:
        "If health rules or scoring settings change, Recalculate All Scores re-scores every account in the company at once. Daniel goes back to Accounts and selects it.",
      recalcResult:
        "Retentia confirms that all nine accounts were recalculated.",
      delete:
        "Last, deleting. Suppose the UK office has closed and its contract has ended. Daniel opens Polaris Media UK and selects Delete. To prevent accidents, the button asks him to click again to confirm, and he does.",
      deleted:
        "The account and its values are removed, and Daniel is taken back to the Accounts list, where Polaris Media now has one child. Only Company Admins can delete accounts.",
      wrap:
        "That's Accounts. You can find any customer with search and filters, export what you see, read exactly why each score is what it is, update values with a note, " +
        "group customers into Parent and Child families with a combined roll-up, and hand accounts over without losing track. Every one of these changes is written to the audit log.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only (the written script keeps the real words). */
export const ttsText = (s) =>
  s.replace(/\bAcme\b/g, "Ack-mee")
    .replace(/\bCSMs\b/g, "C S M's")
    .replace(/\bCSM\b/g, "C S M")
    .replace(/\bARR\b/g, "A R R")
    .replace(/\bCS\b/g, "C S")
    .replace(/\bCXO\b/g, "C X O")
    .replace(/\bNPS\b/g, "N P S")
    .replace(/\bCSV\b/g, "C S V")
    .replace(/\bUK\b/g, "U K")
    .replace(/ \/ /g, " or ")
    .replace(/ & /g, " and ");
