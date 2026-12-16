// Health Rules module: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
//
// What the narration describes is what the code does (app/w/admin/rules/page.tsx, components/rule-builder.tsx,
// components/rule-row.tsx, app/actions/config.ts (saveRuleAction, toggleRuleAction, deleteRuleAction),
// app/actions/accounts.ts (recalcAllAction), lib/scoring.ts, lib/metric-utils.ts, app/w/accounts/[id]/page.tsx):
//   - every account starts at the company's base score; each ACTIVE rule whose condition is true adds its points
//     (negative = deduct); the score is kept between 0 and 100; Green >= green_min, Amber >= yellow_min, else Red;
//   - a rule may carry a flag (Amber or Red); the final status is the worse of the score band and the worst flag;
//   - a condition on a metric with no stored value is false ("missing data never fires a condition");
//   - a rule is a group matching AND (all) or OR (any) of conditions and nested groups (up to four levels deep);
//     number metrics get < <= > >= == != between, dropdown and yes / no metrics get == and !=;
//   - saving checks the rule (name, numbers, options) and recalculates every account's score;
//   - "fires on N account(s)" counts the accounts whose latest score explanation includes the rule;
//   - Edit reopens the same builder in place; Deactivate keeps the rule but stops it counting; Delete is a two-click
//     confirm; each one recalculates all scores and is written to the Company Audit Log;
//   - Recalculate All Scores re-scores every account on demand.
// Numbers match the Acme Cloud Corp sample data in the scratch copy made by prepare-scratch-db.cjs
// (base 100, Green >= 70, Amber >= 40; six rules; Tidewater Energy 100 Green, Lumen Edu Group 70 Red, Media Scale 80 Amber).

export const MODULE = { number: Number(process.env.MODULE_NUMBER || 9), title: "Health Rules" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Signing In & Reading the Health Rules",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll look at Health Rules: the plain checks that turn your metrics into a health score for every customer. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin, because Health Rules is a Company Admin page. " +
        "Daniel types his work email and his password, and selects Sign in.",
      open:
        "In the left-hand menu, under Company Admin, Daniel selects Health Rules.",
      header:
        "The line at the top explains the whole system. Every account starts at one hundred points. Each rule that fires adds or takes away points. " +
        "A score of seventy or more is Green, forty or more is Amber, and anything lower is Red.",
      header2:
        "A rule can also raise a flag, which forces an account to Amber or Red whatever its score. " +
        "And missing data never fires a condition, so an empty metric can't count against a customer.",
      list:
        "Acme has six rules today. Each row shows the rule's name, and underneath, exactly what it checks, how many points it's worth, and any flag. " +
        "On the right, you can see how many accounts it fires on right now.",
      example:
        "Take the first one, Renewal at risk. It fires when the renewal is ninety days away or less, and at the same time adoption is under fifty percent, or sentiment is At-Risk or Detractor. " +
        "It takes away thirty points and flags the account Red, and it fires on three accounts.",
      others:
        "The others are simpler, with one check each: low adoption, negative sentiment, an NPS below zero, two or more open escalations, and no engaged executive sponsor.",
    },
  },
  {
    id: "scene-2",
    title: "Building a New Rule",
    card: "Building a New Rule",
    beats: {
      why:
        "Let's build a new rule. Acme wants an early warning when adoption is under sixty-five percent, together with either an open escalation or an NPS below twenty-five.",
      name:
        "In New rule, Daniel types a name, Adoption slipping with warning signs.",
      points:
        "Points sets how much the rule is worth. A minus number takes points away, and a plus number adds them, so a rule can reward good news too. Daniel enters minus fifteen.",
      flag:
        "Under Flag, he chooses Flag Amber, so any account this rule catches is shown as Amber at least. Active stays ticked.",
      first:
        "Now the conditions. Match is set to AND, meaning all of the following must be true. The first condition is already Adoption. " +
        "For a number, the rule can check less than, greater than, equal to, between, and so on.",
      first2:
        "Daniel keeps less than, and types sixty-five.",
      nested:
        "For the either-or part, he selects plus nested group. A nested group flips to OR, meaning any one of its conditions is enough. " +
        "Its first condition becomes Open Escalations, greater than or equal to one, which catches any account with at least one problem still open.",
      second:
        "Plus condition adds a second line inside the group: NPS, less than twenty-five, for customers who are only lukewarm about the product.",
      read:
        "Read from the top, the rule says: adoption under sixty-five percent, and either an open escalation or an NPS under twenty-five. " +
        "The line under the builder sums up the result: minus fifteen points, plus the flag.",
      save:
        "Daniel selects Add rule. Retentia checks the rule first, so a missing name or number is pointed out instead of saved.",
      saved:
        "The rule is saved, and all seven account scores are recalculated straight away. " +
        "The new rule joins the list, written out in the same plain form, and it already fires on four accounts.",
    },
  },
  {
    id: "scene-3",
    title: "How Rules Change Scores",
    card: "How Rules Change Scores",
    beats: {
      list:
        "So what did that change? Daniel opens Accounts. Tidewater Energy was Green, at one hundred. It's now Amber, at eighty-five.",
      others:
        "Media Scale isn't affected. Its adoption is low, but it has no open escalations and a high NPS, so the either-or part of the rule isn't met.",
      open:
        "Daniel selects Tidewater Energy to see why.",
      explain:
        "Health score explained shows the working. The account starts at one hundred, and the new rule fired, taking away fifteen points, with the exact condition written underneath. That leaves a final score of eighty-five.",
      band:
        "Eighty-five is in the Green band. But the rule's Amber flag outranks the band, so the status is Amber. " +
        "Every account page shows this same breakdown, so anyone can see exactly why a customer has the score it has.",
      history:
        "Score history keeps track as well: each time a score or status changes, a new entry is added.",
    },
  },
  {
    id: "scene-4",
    title: "Editing, Pausing & Removing Rules",
    card: "Editing, Pausing & Removing Rules",
    beats: {
      back:
        "Rules can be changed at any time. Back in Health Rules, Daniel decides the new rule should cost points, but not change the colour on its own.",
      edit:
        "He selects Edit. The same builder opens right inside the row, with everything filled in.",
      change:
        "He sets Flag to No flag, and selects Save rule. Every score is recalculated again, and the row now ends at minus fifteen points, with no flag.",
      pause:
        "Deactivate pauses a rule without losing it. It stays in the list, greyed out and marked inactive, but it no longer counts towards any score, so it now fires on no accounts. Activate would bring it straight back.",
      delete:
        "To remove a rule for good, Delete asks for a second click first, and Daniel clicks again. The rule is gone, and the scores are recalculated once more.",
      audit:
        "Every rule you save, pause, or delete is also recorded in the Company Audit Log.",
      recalc:
        "At the top, Recalculate All Scores re-scores every account on demand. Daniel selects it, and Retentia confirms that seven accounts were recalculated.",
      wrap:
        "That's Health Rules. Each rule is a plain check on your metrics, worth some points, with an optional flag, and every account page shows exactly which rules fired. " +
        "The starting score and the Green and Amber cut-offs are set on Scoring & Schedule, the next page in the menu.",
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
