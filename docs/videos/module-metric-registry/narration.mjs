// Metric Registry module: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
//
// What the narration describes is what the code does (app/w/admin/metrics/page.tsx, components/metric-form.tsx,
// components/metric-row.tsx, app/actions/config.ts, lib/metric-utils.ts, app/w/accounts/[id]/page.tsx,
// components/inline-metric.tsx, app/actions/accounts.ts, components/rule-builder.tsx, app/w/admin/import/page.tsx,
// app/api/template/route.ts, components/importer.tsx):
//   - a metric has Name, Type (Quantitative / Qualitative), Format / Unit (Percentage, Number, Currency, Picklist / Dropdown,
//     Boolean), Goal direction (Higher / Lower is Better), Editable by (Data Import / Admin Only, or CSM & Manager Updatable),
//     Description, and for a picklist its options best -> worst;
//   - the list shows each metric's values and how many rules use it; the arrows reorder (order = account page + template);
//   - Edit reuses the same fields; switching numeric <-> non-numeric clears stored values; saving recalculates scores;
//   - Delete is a two-click confirm, refused while any rule uses the metric (names the rules); otherwise the metric and its
//     values are removed; create / update / delete are written to the Company Audit Log;
//   - on an account, every metric is listed with value, format, who may update it, last update and a Stale label for
//     CSM-updatable metrics that are empty or older than the stale window; admins can update every metric inline,
//     others only CSM & Manager ones; an update recalculates that account's score;
//   - the rule builder's IF list is the registry; numbers get < <= > >= == != between, picklists / yes-no get == and !=;
//   - the Import template has one column per metric in registry order plus a Guide sheet; the importer maps columns to
//     metrics and can create a new metric from an unmatched column.
// Numbers match the Acme Cloud Corp sample data in the scratch copy made by prepare-scratch-db.cjs
// (six metrics; Redwood Clinics: score 0, Customer Sentiment Detractor; Customer Sentiment used by two rules).

export const MODULE = { number: Number(process.env.MODULE_NUMBER || 8), title: "Metric Registry" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Signing In & Touring the Metric Registry",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll look at the Metric Registry: the list of signals your company tracks for every customer, like product usage, survey scores, and how soon a renewal is due. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin, because the Metric Registry is a Company Admin page. " +
        "Daniel types his work email and his password, and selects Sign in.",
      open:
        "In the left-hand menu, under Company Admin, Daniel selects Metric Registry.",
      header:
        "The line at the top sums it up. These are the signals your company tracks, and they decide which columns you can import, what your health rules can check, what each account page shows, and what goes into the Excel template.",
      list:
        "Acme tracks six metrics today. Each row shows the metric's name and a short description, its format, whether it's a measured number or a judgement call, which direction is good, and who's allowed to update it.",
      formats:
        "Adoption is a percentage. Days to Renewal, NPS, and Open Escalations are plain numbers. " +
        "Customer Sentiment is a dropdown with five choices, listed from best to worst, and Executive Sponsor Engaged is a simple yes or no.",
      direction:
        "For most of them, higher is better. For Open Escalations, lower is better, because fewer open problems is good news.",
      usage:
        "On the right, each metric shows how many values are stored for it, and how many health rules use it. Customer Sentiment, for example, has seven values, and two rules depend on it.",
    },
  },
  {
    id: "scene-2",
    title: "Adding a New Metric",
    card: "Adding a New Metric",
    beats: {
      name:
        "Let's add a new metric. Acme wants to track how many of each customer's users have finished product training. " +
        "In Add metric, Daniel types the name, Training Completion.",
      type:
        "Type stays on Quantitative, because this is something you can measure.",
      format:
        "Under Format / Unit, choosing Picklist / Dropdown opens a box for the allowed choices, listed from best to worst. " +
        "Training Completion is a share of users, so Daniel picks Percentage instead.",
      rest:
        "Goal direction stays on Higher is Better. Editable by stays on Data Import / Admin Only for now. " +
        "Daniel adds a short description, and selects Add metric.",
      result:
        "Training Completion is created, and it joins the bottom of the list, with no values and no rules yet.",
      reorder:
        "The small arrows on the left change the order, and this order is the order metrics appear on every account page and in the Excel template. " +
        "Daniel moves Training Completion up two places, next to the other numbers.",
    },
  },
  {
    id: "scene-3",
    title: "Editing & Protecting Metrics",
    card: "Editing & Protecting Metrics",
    beats: {
      edit:
        "Any metric can be changed later. Acme has decided that its CSMs should keep Training Completion up to date themselves, so Daniel opens Edit on it.",
      note:
        "The same fields come back, with one warning underneath: switching between a number format and a non-number format, like a dropdown, clears the values already stored for that metric.",
      save:
        "Daniel sets Editable by to CSM & Manager Updatable, and selects Save metric.",
      saved:
        "Saved, and every score is recalculated straight away. The row now reads CSM & Manager. " +
        "Every metric you add, change, or delete is also recorded in the Company Audit Log.",
      delete:
        "Now let's try to delete Customer Sentiment. Delete asks for a second click first, and Daniel clicks again.",
      refused:
        "Retentia refuses, and names the two health rules that still use it, so a metric your scoring depends on can't disappear by accident. " +
        "You'd edit or delete those rules first. A metric that no rule uses is removed on the second click, together with its stored values.",
    },
  },
  {
    id: "scene-4",
    title: "Metrics on Each Account",
    card: "Metrics on Each Account",
    beats: {
      go:
        "So how do metrics work in practice? Daniel opens Accounts, and selects Redwood Clinics, a customer that's struggling.",
      explain:
        "Its health score is zero, and Health score explained shows why. Every account starts at one hundred, and each rule that fires takes points away. " +
        "Each rule is built from metrics. Negative sentiment fired because Customer Sentiment is Detractor.",
      table:
        "Further down, the Metrics table lists all seven metrics in registry order, with each value, its format, and when it was last updated.",
      pills:
        "The labels show who can update each one. The imported numbers are Import / Admin only, while Customer Sentiment, Executive Sponsor Engaged, and the new Training Completion are CSM & Manager updatable. " +
        "Training Completion has no value yet, so it's marked Stale, a nudge to fill it in.",
      update:
        "As an admin, Daniel can update any metric right here. A CSM could update only the ones marked CSM & Manager. " +
        "Daniel has just heard from the clinic, so he selects update on Customer Sentiment, picks Neutral, adds a short note for the audit log, and selects Save.",
      training:
        "He fills in Training Completion too: forty percent, and Save.",
      saved:
        "Both values now show today's date and Daniel's name, and the Stale label is gone.",
      result:
        "Back at the top, the score has been recalculated. Negative sentiment no longer fires, so Redwood Clinics moves from zero to fifteen. " +
        "It's still red, because its renewal is close and few of its users are active, but the score now reflects the latest news.",
    },
  },
  {
    id: "scene-5",
    title: "Metrics Across Retentia",
    card: "Metrics Across Retentia",
    beats: {
      rules:
        "Metrics are also the building blocks of health rules. Daniel opens Health Rules. In New rule, the IF list offers every metric in the registry, including Training Completion.",
      numeric:
        "Pick a number metric, like Training Completion, and the rule can compare it: less than, greater than, between, and so on.",
      picklist:
        "Pick a dropdown metric, like Customer Sentiment, and the rule offers equals or not equals, with the metric's own choices. " +
        "Building rules has a module of its own, so Daniel leaves this one unsaved.",
      import:
        "On Import Excel / CSV, the Download template button gives you a spreadsheet with one column for every metric, in registry order, plus a guide sheet with each metric's format and allowed values. " +
        "When you import, your file's columns are matched to these same metrics, and a column that doesn't match yet can become a new metric right there.",
      wrap:
        "That's the Metric Registry. Define each signal once, with its format, which direction is good, and who keeps it current, " +
        "and Retentia uses it everywhere: on every account, in your health rules, and in your imports.",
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
