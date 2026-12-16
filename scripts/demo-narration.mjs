// Narration beats for the Retentia product demo. Each beat's audio starts when its on-screen action starts.
// Edit wording here; timings adapt automatically to the generated voiceover.
export const SCENES = [
  {
    title: "The problem and the Retentia thesis",
    beats: {
      intro: "Here's a pattern we see in almost every scaling company. Early-stage startups sign up for big, expensive Customer Success suites, then pay for dozens of enterprise features that nobody uses. Meanwhile, the real churn risk stays hidden until renewal week, when it's already too late to fix.",
      thesis: "Retentia takes a different approach. It's a lean, precision early-warning system for Founders, CEOs and business leaders. It mirrors your real org hierarchy, ingests the spreadsheets you already have in seconds, and pinpoints exactly where executive attention needs to go.",
      login: "That means less money spent on software, and fewer leadership hours lost. Let's sign in as the platform owner and see how it works.",
    },
  },
  {
    title: "Multi-tenant control and workspace entry",
    beats: {
      console: "This is the Platform Console. As the product owner, I can onboard customer companies, set plan tiers and seat limits, and manage each company's administrators, all from a single screen.",
      tenant: "Every company is a fully isolated tenant. Each query and each export is scoped to one company, so Northstar Cloud can never see Helix Robotics' data, and Helix can never see Northstar's.",
      inspect: "When a customer needs help, I can step into their workspace directly. A banner stays pinned at the top the whole time, and every action I take is recorded in the platform audit log.",
    },
  },
  {
    title: "Organizational hierarchy and role-based visibility",
    beats: {
      open: "Retentia doesn't force you into a fixed hierarchy. Each company defines its own roles and business units, then builds its reporting chain to any depth.",
      tree: "Here at Northstar, the CEO sits at the top. Below her is the VP of Customer Success, then a Director, and two CSMs who own the actual book of business.",
      visibility: "Visibility follows that chain automatically. The CEO and the VP see portfolio risk rolled up across every account beneath them. The Director sees her team's portfolio, and each CSM stays focused on their own accounts.",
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
      rules: "Now, the engine behind it. Health rules are plain IF, AND, OR logic, built visually from your own metrics.",
      rule: "This rule says: if client attrition risk is above fifteen percent, and either adoption is under forty percent or the executive sponsor has gone cold, deduct thirty-five points and flag the account red. No code, no consultants, and every score recalculates instantly.",
      overview: "Here's the payoff for a Founder or a VP. The overview shows how much of the portfolio is red, which renewals are coming up, and the top risks across the whole organization.",
      account: "Open any flagged account and you see exactly why it's red: the starting score, every rule that fired, and the precise points each one deducted. Nothing is a black box.",
      digest: "Every leader also gets a digest scoped to their own team, with red and yellow accounts, score drops, upcoming renewals, and stale fields, ready to export in one click.",
      close: "That's Retentia. Lean, precise early warning, built around your hierarchy and your data, at a fraction of the cost of a bloated suite. So your leaders spend their time exactly where it protects revenue.",
    },
  },
];
