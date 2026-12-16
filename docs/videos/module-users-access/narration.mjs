// Users & Access module: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
//
// What the narration describes is what the code does (app/w/admin/users, app/actions/org.ts, lib/scope.ts, lib/auth.ts):
//   - a person sees the accounts they own, every account owned by anyone below them in the reporting line (any depth),
//     accounts in extra business units granted to them (sub-units included), extra accounts granted one by one,
//     and the child accounts of any parent account they or their team own; Company Admins see the whole company;
//   - a Role is a label (used in filters); it does not change what anyone can see;
//   - non-admins have no Company Admin menu, and every admin page sends them back to the Overview;
//   - a disabled person is signed out at once and cannot sign in again; only active people use a seat.
// Numbers match the Acme Cloud Corp sample data in the scratch copy made by prepare-scratch-db.cjs
// (7 of 20 seats before, Aisha Patel owns 3 accounts, Bluefin Logistics is Marcus Webb's account).

export const MODULE = { number: Number(process.env.MODULE_NUMBER || 6), title: "Users & Access" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Signing In & Touring Users & Access",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll look at Users & Access: how you add the people on your team, decide what each of them can see, and hand over their customers when someone moves on. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin, because managing people is a Company Admin task. " +
        "Daniel types his work email and his password, and selects Sign in.",
      open:
        "In the left-hand menu, under Company Admin, Daniel selects Users & Access.",
      seats:
        "At the top, Retentia shows how many seats are in use: seven of the twenty that Acme's Growth plan includes. Only active people take up a seat.",
      tree:
        "Further down is the reporting hierarchy, which shows who reports to whom. Thomas Grant, the executive, sits at the top. " +
        "Elena Park, who leads customer success, reports to him, and three team members report to her: Aisha Patel, Marcus Webb, and Reb Dol.",
      badges:
        "Daniel and Rachel Kim carry the Admin badge, which makes them Company Admins. " +
        "On the right of each line, you can see how many accounts each person looks after, how many people report to them, and whether they've been given any extra access, like Reb here.",
      rules:
        "This hierarchy matters, because it decides what people can see. Everyone sees the accounts they look after, plus every account looked after by the people below them, however many levels down. " +
        "So Elena sees all of her team's accounts, and Thomas sees everything below him. Company Admins see the whole company.",
    },
  },
  {
    id: "scene-2",
    title: "Adding a New Team Member",
    card: "Adding a New Team Member",
    beats: {
      form:
        "Let's add someone new. Acme has just hired Priya Shah. In Add user, Daniel types her name and her work email.",
      role:
        "He picks her role, CSM, and her team, the Mid-Market business unit. " +
        "A role is simply a job label that you set up under Roles & Business Units. It's handy for filtering, but it doesn't change what anyone can see.",
      details:
        "He adds her job title and her country, and sets Reports to Elena Park, so Priya joins Elena's team. From now on, Elena will see Priya's accounts too.",
      password:
        "The password can be left blank. Retentia then creates a strong temporary password that follows the company's password rules. " +
        "Priya won't be a Company Admin, so that box stays unticked. Daniel selects Add user.",
      result:
        "Priya is added, and her temporary password appears right here, ready to share with her. " +
        "Seats in use go up to eight of twenty. If Acme ever reached its seat limit, Retentia would stop anyone new being added until the plan is raised.",
      tree:
        "And in the hierarchy, Priya now appears under Elena Park.",
    },
  },
  {
    id: "scene-3",
    title: "Updating a Person's Details & Granting Extra Access",
    card: "Reporting Lines & Extra Access",
    beats: {
      open:
        "Daniel selects Priya's name to open her page.",
      header:
        "The line under her name sums up her access. She looks after no accounts yet, has no direct reports, and sees no accounts through the hierarchy. She's marked Active.",
      buttons:
        "At the top right, Disable switches a person off without moving their customers, and Reset password gives them a new temporary password and signs them out everywhere.",
      profile:
        "Profile & reporting line holds everything Daniel just entered, and any of it can be changed here later, including who she reports to. " +
        "Retentia won't allow a loop, where someone ends up reporting to a member of their own team. " +
        "Ticking Company Admin would give her the admin menu and every account in the company.",
      extra:
        "Below that is Additional access. It adds access on top of a person's own accounts and team, for example to cover a colleague who's away. " +
        "You can add whole business units, which also covers any units inside them, or pick specific accounts.",
      grant:
        "Marcus Webb is going on leave, so Priya will cover one of his customers, Bluefin Logistics. Daniel selects it, and selects Save additional access.",
      saved:
        "Saved: no business units, and one account. Every change on this page is recorded in the Company Audit Log.",
    },
  },
  {
    id: "scene-4",
    title: "Offboarding: Handing Over a Book of Business",
    card: "Offboarding & Handing Over Customers",
    beats: {
      back:
        "Now, a different situation. Aisha Patel is leaving Acme, and Priya will take over her customers. Daniel goes back to Users & Access and opens Aisha's page.",
      aisha:
        "Aisha looks after three accounts.",
      offboard:
        "At the bottom is Offboarding. In one step, it moves every account a person looks after, and everyone who reports to them, to the person taking over.",
      successor:
        "Daniel picks Priya Shah as the successor. Also move additional access is ticked, so any extra access Aisha had goes to Priya too. " +
        "And Disable Aisha afterwards is ticked, so her sign-in stops working straight away, and her seat is freed.",
      go:
        "Daniel selects Transfer & offboard.",
      result:
        "Done. Three accounts have moved to Priya Shah, and Aisha has been disabled.",
      list:
        "Back on Users & Access, Aisha is crossed out and marked Disabled. Priya now looks after three accounts and has one extra access, and seats in use are back to seven of twenty.",
      audit:
        "The Company Audit Log records every step: the new user, the extra access, and the hand-over, with how many accounts moved, who received them, and who made the change.",
    },
  },
  {
    id: "scene-5",
    title: "Seeing the Access Rules in Action",
    card: "Access Rules in Action",
    beats: {
      signout:
        "Finally, let's see these rules from Priya's side. Daniel signs out.",
      login:
        "Priya signs in with her work email and the temporary password she was given. She can change it any time, in My profile.",
      overview:
        "Priya isn't a Company Admin, so there's no Company Admin menu at all. " +
        "Her Overview counts just four accounts: the three she took over from Aisha, and Bluefin Logistics, which she's covering for Marcus.",
      accounts:
        "The Accounts list shows the same four, and nothing else in the company.",
      blocked:
        "Even if Priya types the address of the Users & Access page directly, Retentia sends her straight back to her Overview.",
      disabled:
        "Priya signs out. Now, Aisha tries to sign in with her old password.",
      refused:
        "Retentia turns her away, because her user is disabled. Her customers are already safe with Priya.",
      wrap:
        "That's Users & Access. Add people in seconds, place them in your reporting lines, give extra access exactly where it's needed, " +
        "and hand over a whole book of customers in one step, with every change on the record.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only (the written script keeps the real words). */
export const ttsText = (s) =>
  s.replace(/\bAcme\b/g, "Ack-mee")
    .replace(/\bCSM\b/g, "C S M")
    .replace(/ & /g, " and ");
