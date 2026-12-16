// Narration for the v2 (PilotOpsAI-branded) demo. Written with normal spelling; ttsText() below fixes pronunciation
// for en-US-AvaNeural only (slides and UI keep "Retentia" / "PilotOpsAI").
export function ttsText(s) {
  return s
    .replace(/PilotOpsAI/g, "Pilot Ops A.I.")
    .replace(/Retentia/g, "Reh-ten-sha")
    .replace(/IF\s*\/\s*AND\s*\/\s*OR|IF,\s*AND,\s*OR/g, "if, and, or")
    .replace(/\broll up\b/gi, "roll-up")
    .replace(/\bROI\b/g, "R.O.I.");
}

export const SCENES = [
  {
    title: "Intro infographics: the startup CS trap and how Retentia works",
    beats: {
      card1: "Early-stage startups and growing businesses burn thousands on bloated Customer Success tools with almost zero ROI. Months of implementation, features nobody adopts, and churn risk buried in spreadsheets until renewal week.",
      card2: "That's why PilotOpsAI built Retentia: a lean, precision early-warning system. It mirrors your org, tracks only the KPIs that matter, ingests your spreadsheets in seconds, and turns IF/AND/OR rules into transparent risk scores.",
      login: "Let's sign in as the platform owner and see Retentia in action.",
    },
  },
  {
    title: "Multi-tenant control and workspace entry",
    beats: {
      console: "This is the Retentia Platform Console. As the product owner, I can onboard customer companies, set plan tiers and seat limits, and manage each company's administrators, all from a single screen.",
      tenant: "Every company is a fully isolated tenant. Each query and each export is scoped to one company, so Northstar Cloud can never see Helix Robotics' data, and Helix can never see Northstar's.",
      inspect: "When a customer needs help, I can step into their workspace directly. A banner stays pinned at the top the whole time, and every action I take is recorded in the platform audit log.",
    },
  },
  {
    title: "Organizational hierarchy and role-based visibility",
    beats: {
      open: "Retentia doesn't force you into a fixed hierarchy. Each company defines its own roles and business units, then builds its reporting chain to any depth.",
      tree: "Here at Northstar, the CEO sits at the top. Below her is the VP of Customer Success, then a Director, and two CSMs who own the actual book of business.",
      visibility: "Visibility follows that chain automatically. The CEO and the VP get a portfolio risk roll up across every account beneath them. The Director sees her team's portfolio, and each CSM stays focused on their own accounts.",
      access: "When coverage changes, an admin can grant extra access to a team or to a single account. And when someone leaves, one click hands their whole book and their direct reports to a successor.",
    },
  },
  {
    title: "Custom metric registry",
    beats: {
      open: "Next, the Metric Registry. This is where leaders choose the signals that actually matter to their business, instead of inheriting a rigid, bloated CRM schema.",
      rows: "Northstar tracks ARR in dollars, product adoption as a percentage, client attrition risk, where lower is better, and executive sponsor sentiment, a picklist the CSM updates after every executive conversation.",
      edit: "Every metric has a type, a unit, a goal direction, and a rule for who may edit it. Hard numbers come in through imports, while judgment calls stay with the people closest to the customer.",
    },
  },
  {
    title: "Account creation and live Excel ingestion",
    beats: {
      manual: "Getting data in takes seconds. You can add an account by hand, with its owner, business unit, renewal date, and whatever metrics you already know.",
      saved: "The moment it's saved, the account is scored, and you can see exactly why.",
      upload: "Most teams already keep this data in a spreadsheet. So let's upload the file Northstar uses today, with eight real B2B accounts.",
      mapping: "Retentia reads the file right in the browser and matches every column on its own: account name, owner, business unit, renewal date, and each metric in the registry. Owners are matched to real users, and any column it doesn't recognize can become a brand new metric with one click.",
      import: "Click import, and every account is created and scored immediately.",
      list: "And here's the whole portfolio, already sorted by risk, with every metric side by side.",
    },
  },
  {
    title: "Rule engine and executive early-warning triage",
    beats: {
      rules: "Now, the engine behind it. Health rules are plain IF/AND/OR logic, built visually from your own metrics.",
      rule: "This rule says: if client attrition risk is above fifteen percent, and either adoption is under forty percent or the executive sponsor has gone cold, deduct thirty-five points and flag the account red. No code, no consultants, and every score recalculates instantly.",
      overview: "Here's the payoff for a Founder or a VP. The overview shows how much of the portfolio is red, which renewals are coming up, and the top risks across the whole organization.",
      account: "Open any flagged account and you see exactly why it's red: the starting score, every rule that fired, and the precise points each one deducted. Nothing is a black box.",
      digest: "Every leader also gets a digest scoped to their own team, with red and yellow accounts, score drops, upcoming renewals, and stale fields, ready to export in one click.",
    },
  },
  {
    title: "Closing card",
    beats: {
      closing: "Stop losing revenue to late surprises or paying for bloated tools your team never uses. Give your leadership team a clear early-warning system in minutes. Reach out to our team at sales at pilot ops a i dot co to see Retentia in action with your own customer data.",
    },
  },
];
