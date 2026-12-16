// Module 1B · Overview & Executive Pulse: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
// The numbers quoted match the Acme Cloud Corp sample data on 14 Dec 2026 (7 accounts company-wide,
// 3 Green / 1 Amber / 3 Red, 3 renewals in the 90-day window; Marcus Webb owns 3 accounts).
// Renewal windows are counted from today, so a much later re-recording may need the renewal lines adjusted.

export const MODULE = { number: "1B", title: "Overview & Executive Pulse" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Landing on the Overview Screen",
    beats: {
      intro:
        "Welcome to Retentia. In this module, we'll look at the Overview: the first screen you see when you sign in, and the quickest way to check on your customers. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin at Acme Cloud Corp. A Company Admin can see every customer account in the company. " +
        "Daniel types his work email and his password, and selects Sign in.",
      overview:
        "Retentia opens straight onto the Overview. Think of it as a morning pulse check for leaders and managers. " +
        "Daniel's name and job title sit in the top right corner, and the line under the page title confirms he's looking at every account in the company.",
      cards:
        "Along the top is a row of five summary cards. The moment you sign in, they tell you how healthy your customers are, and which contracts are coming up for renewal. " +
        "Below them, Top Risks lists the customers that need help first.",
    },
  },
  {
    id: "scene-2",
    title: "Reading the Top-Line Health & Renewal KPIs",
    card: "Reading the Top-Line Health & Renewal KPIs",
    beats: {
      total:
        "Let's read the cards from left to right. The first, Accounts in View, is the total number of customer accounts you're looking at. " +
        "For Daniel, that's all seven of Acme's customers. Underneath is their average health score: sixty-four, out of a hundred.",
      green:
        "Next is Green. These are healthy customers: they use the product, they're happy, and the relationship is going well. " +
        "Acme has three, or forty-three percent.",
      amber:
        "Then Amber. Amber is an early warning. Nothing has gone wrong yet, but something is slipping, like a customer using the product less than before. " +
        "Spotting it here means you can step in before a small problem becomes a big one. Acme has one Amber account.",
      red:
        "Red means a customer needs help right now. They may be unhappy, or even thinking about leaving. Acme has three Red accounts.",
      renewals:
        "And the last card counts renewals in the next ninety days: customers whose contract comes up for renewal within three months. " +
        "Three contracts are due, and the note underneath warns that all three are at risk.",
      wrap:
        "So in a few seconds, anyone on the team can see how many customers are doing well, how many are showing early warning signs, and how many need urgent attention before their renewal.",
    },
  },
  {
    id: "scene-3",
    title: "One-Click Drill-Down from KPI Cards to Actionable Accounts",
    card: "One-Click Drill-Down from KPI Cards to Actionable Accounts",
    beats: {
      intro:
        "These cards aren't just numbers. Each one is a shortcut. Point at a card, and it lifts slightly, with a small arrow in its corner, to show that it opens.",
      amber:
        "Daniel selects the Amber card. Retentia goes straight to the Accounts list, already filtered to Amber, so only the account behind that number is shown.",
      row:
        "Here it is: Media Scale, on Acme's Small and Medium team. The status filter at the top is already set to Amber, " +
        "so there's no hunting through filters or spreadsheets. Daniel can open the account and act on it right away.",
      back:
        "Now Daniel heads back to the Overview, using the first link in the left-hand menu.",
      renewals:
        "This time, he selects the Renewals card. Again, the list opens already filtered, to the three accounts renewing in the next ninety days, " +
        "each with its owner, its health, and its renewal date.",
      narrow:
        "Need a tighter window? Daniel changes the renewal filter to thirty days, and selects Filter. " +
        "Now only Redwood Clinics remains: the one contract due within the next month.",
      wrap:
        "Every health and renewal card works the same way. One click takes you from a number on the Overview to the exact customers behind it.",
    },
  },
  {
    id: "scene-4",
    title: "Scoped Overview: How a CSM Sees Their Own Portfolio",
    card: "Scoped Overview: How a CSM Sees Their Own Portfolio",
    beats: {
      intro:
        "So far, we've seen the Overview through a Company Admin's eyes, covering the whole company. " +
        "Now let's see how it looks for someone who manages their own set of customers.",
      signout:
        "Daniel selects Sign out, at the bottom of the left-hand menu, and Retentia returns to the sign-in page.",
      login:
        "This time, we'll sign in as Marcus Webb, a Customer Success Manager on Acme's Enterprise team. " +
        "A Customer Success Manager is simply the person who looks after a group of customers, day to day.",
      overview:
        "Marcus lands on the same Overview, with the same five cards. But the line under the title has changed: " +
        "it now explains that he sees his own accounts, his team's accounts, and any that are shared with him.",
      kpis:
        "And the numbers are his alone. Three accounts, instead of seven. Two Green, no Amber, and one Red. " +
        "And just one renewal due in the next ninety days, flagged as at risk.",
      wrap:
        "That's the Overview. A Company Admin sees the whole company at a glance, while each manager automatically sees only the customers they own. " +
        "Everyone starts the day with the same simple picture, focused on exactly what they need to act on.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only ("Acme" spelled so it is said crisply). */
export const ttsText = (s) => s.replace(/\bAcme\b/g, "Ack-mee");
