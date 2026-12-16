// Module 4 · Digest & Action Report: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
// The numbers quoted match the Acme Cloud Corp sample data in the scratch copy made by prepare-scratch-db.cjs
// (7 accounts company-wide, 3 owned by Marcus Webb; weekly report).
//
// In the product, the Digest and the Action Report are ONE page ("Digest & Action Report", /w/digest):
// a summary strip and three lists (Red/Amber & score drops, upcoming renewals, stale manual fields), each row
// with its owner, plus Export .xlsx / .csv. The cadence is set by a Company Admin under Scoring & Schedule.
// Scenes 2 and 3 therefore walk the same page: first as a briefing (what changed), then as a follow-up list (who acts).

export const MODULE = { number: 4, title: "Digest & Action Report" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Company Admin Login & Opening the Digest",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll look at the Digest and Action Report: one page that turns everything that changed across your customers into a short, prioritized briefing. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll start as Daniel Ortiz, a Company Admin, who can see every customer account across the company. " +
        "Daniel types his work email and his password, and selects Sign in.",
      open:
        "In the left-hand menu, just below Accounts, is Digest and Action Report. Daniel selects it.",
      layout:
        "Here it is. The line under the title says what this report covers. It's a weekly report, it shows what changed since the seventh of December, and it includes all seven of Acme's accounts. " +
        "Below that are three summary numbers, and then three short lists. " +
        "Retentia builds all of this from the live customer records every time the page opens, so nobody has to dig through dozens of accounts every morning to find out what changed.",
    },
  },
  {
    id: "scene-2",
    title: "Inside the Automated Digest",
    card: "Inside the Automated Digest",
    beats: {
      summary:
        "Let's start with the three summary numbers. The first counts accounts that are Red or Amber, or whose score has dropped. There are four, and two of them got worse this week. " +
        "The second counts renewals coming up in the next ninety days. There are three, and none of them is Green. " +
        "The third counts details that a manager keeps up to date by hand, but hasn't checked recently. There are six, and we'll come back to those shortly.",
      risks:
        "The first list shows every Red or Amber account, and any account whose score dropped. " +
        "For each one, you see its health today, its health at the start of the week, and the change. " +
        "Accounts that slipped into a worse color are shaded and marked status worsened, so they always sit at the top.",
      movers:
        "Bluefin Logistics was Amber, with a score of fifty-five, at the start of the week. Today it's Red. " +
        "Lumen Edu Group was Green, and has slipped to Red. " +
        "Redwood Clinics was already Red, and its score fell by another twenty-five points. " +
        "And Media Scale is a brand-new account, so there's nothing to compare it with yet.",
      drivers:
        "On the right, Top drivers explains why, in plain words: a renewal at risk, low product adoption, or negative customer sentiment. " +
        "So a leader sees not just who is slipping, but what's behind it.",
      renewals:
        "The second list is upcoming renewals, sorted by how soon each contract is due. " +
        "Redwood Clinics renews in just twenty-eight days, so that number is shown in red. Bluefin follows in forty-three days, and Lumen in sixty-eight. " +
        "All three are Red today. These are the conversations to have this week, not next quarter, and nobody needed a status meeting to find them.",
      schedule:
        "How often does the report look back? That's set by a Company Admin, under Scoring and Schedule. " +
        "Here, Daniel can choose a daily, weekly or monthly report, how many days ahead to look for renewals, and after how many days a hand-kept detail counts as out of date. " +
        "Acme uses weekly, ninety days, and thirty days. The report is read right here, inside Retentia.",
    },
  },
  {
    id: "scene-3",
    title: "Exploring the Action Report",
    card: "Exploring the Action Report",
    beats: {
      owners:
        "Daniel heads back to Digest and Action Report. If the Digest tells you what changed, the Action Report turns it into follow-up. " +
        "Every row names an owner: the person responsible for that customer. Bluefin belongs to Marcus Webb. Lumen and Redwood belong to Aisha Patel. " +
        "So every issue already has someone to act on it.",
      stale:
        "The third list is the most practical one. It shows details that the account's manager fills in by hand, such as customer sentiment, or whether an executive sponsor is engaged, " +
        "that haven't been refreshed in thirty days, or were never filled in at all. " +
        "Polaris Media has never recorded an executive sponsor. Tidewater Energy's sentiment was last checked at the end of September. " +
        "Each row is a small, concrete task, with the owner's name right next to it.",
      inspect:
        "To look into any item, just select the account name. Daniel opens Bluefin Logistics.",
      account:
        "The account page tells the full story. On the left, the health score is explained rule by rule, starting from one hundred. " +
        "On the right, the score history: Green in mid-November, Amber for three weeks, and now Red. " +
        "And down in the details, Customer Sentiment is labeled Stale, because nobody has updated it since October. That's exactly what Marcus should refresh on his next call.",
      export:
        "Back on the report, the two buttons in the top right corner export it. Daniel selects Export .xlsx, and an Excel spreadsheet downloads straight away. " +
        "Each of the three lists lands on its own sheet, with the owner and the business unit on every row, so the follow-ups can be sorted, shared in a team meeting, and tracked to done. " +
        "There's a plain C S V option too.",
    },
  },
  {
    id: "scene-4",
    title: "Role Perspective: Admin Roll-Up vs. CSM Action Queue",
    card: "Role Perspective: Admin Roll-Up vs. CSM Action Queue",
    beats: {
      intro:
        "So far, we've seen the company-wide view: every account, and every owner's follow-ups. Now let's see what a single manager sees.",
      signout:
        "Daniel selects Sign out, at the bottom of the left-hand menu.",
      login:
        "This time, we'll sign in as Marcus Webb, a Customer Success Manager on Acme's Enterprise team, who looks after three customer accounts.",
      open:
        "Marcus's menu is shorter, because the Company Admin tools aren't there. He opens Digest and Action Report, just like Daniel did.",
      scoped:
        "Same page, same layout. But the line under the title now says three accounts, not seven. " +
        "And the numbers have narrowed: one account at risk, one renewal in the next ninety days, and three details to refresh.",
      lists:
        "Bluefin Logistics is the only account in his first list, and the only renewal in the second. " +
        "And every out-of-date detail is on one of his own accounts: Tidewater, Bluefin, and Granite Peak. This is Marcus's personal to-do list for the week.",
      wrap:
        "That's the Digest and Action Report. A Company Admin gets a company-wide roll-up, with every team's issues and owners in one place. " +
        "Each manager automatically sees only the updates and follow-ups for their own accounts. " +
        "Everyone stays focused, and critical customer issues don't slip through the cracks.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only (the written script keeps the real words). */
export const ttsText = (s) =>
  s.replace(/\bAcme\b/g, "Ack-mee")
    .replace(/Export \.xlsx/g, "Export, dot X L S X,")
    .replace(/\bEdu\b/g, "Ed-you");
