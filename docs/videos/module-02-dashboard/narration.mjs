// Module 2 · Portfolio Dashboard & Role-Based Visibility: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
// The numbers quoted match the Acme Cloud Corp sample data (7 accounts company-wide, 3 owned by Marcus Webb).

export const MODULE = { number: 2, title: "Portfolio Dashboard & Role-Based Visibility" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Company Admin Login & the Dashboard Tab",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll explore the Dashboard: a single page that shows how every customer relationship is doing, at a glance. " +
        "As before, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll start as Daniel Ortiz, a Company Admin. A Company Admin can see every customer account across the whole company. " +
        "Daniel types his work email and his password, and selects Sign in.",
      open:
        "Retentia opens on the Overview screen. In the left-hand menu, right between Overview and Accounts, is the Dashboard. Daniel selects it.",
      layout:
        "This is the Dashboard: one visual command center for the whole customer portfolio. " +
        "Along the top are four headline numbers: how many accounts are in view, their average health score, how many renewals are at risk in the next ninety days, and how many renewals are already overdue. " +
        "Underneath sit the charts. They're built straight from the live customer records every time the page opens, so nobody has to keep a spreadsheet up to date by hand.",
    },
  },
  {
    id: "scene-2",
    title: "Reading the Portfolio Charts",
    card: "Reading the Portfolio Charts",
    beats: {
      distribution:
        "Let's read the charts one at a time. First, Portfolio Health Distribution. Every customer gets a simple traffic-light status. " +
        "Green means the relationship is healthy. Amber means it needs some early attention. And Red means it's at immediate risk. " +
        "Across Acme, three accounts are Green, one is Amber, and three are Red.",
      units:
        "Next, Health and Risk by Business Unit. These are Acme's own internal teams: Enterprise, Mid-Market, and Small and Medium. " +
        "Each bar shows that team's mix of Green, Amber and Red, side by side. " +
        "So a leader can see at once that Mid-Market carries the most Red, and is the team to support first.",
      renewals:
        "Then, the Renewal Pipeline. This groups upcoming contract renewals by how soon they're due: " +
        "within thirty days, thirty-one to sixty days, sixty-one to ninety days, and more than ninety days away. " +
        "Here, a Red account renews within the next thirty days, and another Red account follows in each of the next two windows. " +
        "Those are the renewals to act on now, not next quarter.",
      drivers:
        "Further down, Top Early-Warning Drivers lists the warning signs that show up most often, such as a renewal at risk, low product adoption, or negative sentiment. " +
        "It tells you not just who is struggling, but why, so the team knows where to start.",
      regions:
        "And the Regional breakdown groups accounts by the country of each team. Acme hasn't given its teams a country yet, so everything sits under Unspecified. " +
        "Once countries are added, this chart splits by region automatically.",
    },
  },
  {
    id: "scene-3",
    title: "Exporting Presentation-Ready PDF Reports",
    card: "Exporting Presentation-Ready PDF Reports",
    beats: {
      intro:
        "Now, let's say Daniel has a leadership meeting this afternoon. Back at the top of the Dashboard, in the top right corner, is the Export to PDF button.",
      click:
        "Daniel selects it, and the print window opens, ready to save the Dashboard as a PDF.",
      preview:
        "Notice how clean the report looks. The menu and buttons are hidden, and a header at the top names the company, says who prepared it, and stamps the exact date and time it was generated. " +
        "Every chart from the screen comes along, laid out on a landscape page.",
      save:
        "Daniel selects Save. One click, and he has a presentation-ready report for a leadership meeting or a customer review. No screenshots, and no building slides by hand.",
    },
  },
  {
    id: "scene-4",
    title: "Switching Roles: Company Admin vs. CSM View",
    card: "Switching Roles: Company Admin vs. CSM View",
    beats: {
      intro:
        "So far, we've seen the Dashboard through a Company Admin's eyes, with every account in the company. " +
        "But in a real organization, each person should only see the customers they're responsible for. Let's see that in action.",
      signout:
        "Daniel selects Sign out, at the bottom of the left-hand menu, and Retentia returns to the sign-in page.",
      login:
        "This time, we'll sign in as Marcus Webb, a Customer Success Manager on Acme's Enterprise team. " +
        "Marcus looks after his own small set of customer accounts.",
      open:
        "Notice that Marcus's menu is shorter. The Company Admin tools aren't there at all. He selects Dashboard, just like Daniel did.",
    },
  },
  {
    id: "scene-5",
    title: "Scoped Dashboard Visibility in Action",
    card: "Scoped Dashboard Visibility in Action",
    beats: {
      kpis:
        "Here's the same Dashboard, with exactly the same layout. But look at the numbers. " +
        "Marcus sees three accounts, not seven, and just one at-risk renewal instead of three.",
      distribution:
        "His health chart shows only his own customers: two Green, and one Red.",
      units:
        "The business unit chart shows only Enterprise, the team his accounts belong to. Mid-Market, and Small and Medium, simply aren't part of his view.",
      renewals:
        "His renewal pipeline narrows too: one Red renewal in the thirty-one to sixty day window, and two healthy renewals further out.",
      drivers:
        "And the early-warning drivers count only the warning signs on his own accounts, so he knows exactly where to focus this week.",
      export:
        "Marcus can export his Dashboard to PDF in exactly the same way. And notice the header: his report covers only the accounts visible to him.",
      wrap:
        "That's the Dashboard. A Company Admin sees every team and every account, rolled up across the whole business. " +
        "Each manager automatically sees only their own portfolio. That keeps everyone focused, protects data boundaries, and gives every person tailored insights, with no extra setup.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only. */
export const ttsText = (s) => s.replace(/\bPDF\b/g, "P D F");
