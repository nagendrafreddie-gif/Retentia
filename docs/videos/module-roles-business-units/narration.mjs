// Roles & Business Units module: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.
//
// What the narration describes is what the code does (app/w/admin/org/page.tsx, app/actions/org.ts, lib/bu.ts, lib/scope.ts,
// components/account-modal.tsx, app/w/accounts/page.tsx, app/w/dashboard/page.tsx):
//   - Business units are the tenant's OWN internal teams, nestable to any depth (parent unit), each with an optional
//     country (inherited by sub-units that have none) and industry / sector tag; customer Parent / Child accounts are
//     a separate thing, set on each account;
//   - a unit's counts, the Accounts / Dashboard unit filters and unit access grants all include its sub-units;
//   - the Parent unit list in Edit leaves out the unit itself and its own sub-units (no loops);
//   - Roles are job-title labels (Add, comma separated; Rename; Delete with a second click); they are used in filters
//     (Accounts > owner role) and do not change what anyone can see;
//   - deleting a role or unit clears it from people and accounts, never deletes them; a deleted unit's sub-units move up.
// Numbers match the Acme Cloud Corp sample data in the scratch copy made by prepare-scratch-db.cjs
// (Enterprise 3 accounts / Mid-Market 3 / Small-Medium 1; Marcus Webb owns 3 Enterprise accounts; Aisha Patel owns
// Lumen Edu Group, Polaris Media and Redwood Clinics in Mid-Market; CSMs are Marcus and Aisha).

export const MODULE = { number: Number(process.env.MODULE_NUMBER || 7), title: "Roles & Business Units" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Signing In & Touring Roles & Business Units",
    beats: {
      intro:
        "Welcome back to Retentia. In this module, we'll look at Roles & Business Units: the place where you describe your own company, with the job titles your people hold and the internal teams they work in. " +
        "As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin, because setting up roles and teams is a Company Admin task. " +
        "Daniel types his work email and his password, and selects Sign in.",
      open:
        "In the left-hand menu, under Company Admin, Daniel selects Roles & Business Units.",
      header:
        "This page holds two lists. Business units are your own internal teams, and roles are your own job titles. " +
        "Whatever you set up here fills the dropdowns across Retentia: on each person, on each account, in the importer, and in the filters.",
      units:
        "Acme has three business units today: Enterprise, Mid-Market, and Small-Medium. " +
        "Next to each one, you can see how many people belong to it, and how many customer accounts it looks after.",
      note:
        "One thing to keep clear: business units describe your own company, not your customers. " +
        "If a customer has a parent company with branches of its own, that's a parent and child account hierarchy, which you set on the account itself, under Accounts. This blue note is a reminder of exactly that.",
      roles:
        "Further down are Acme's four roles: CS Intern, CSM, Executive / CXO, and VP of Customer Success, each with the number of people who hold it.",
    },
  },
  {
    id: "scene-2",
    title: "Building Out Your Teams",
    card: "Building Out Your Teams",
    beats: {
      form:
        "Let's give Acme a little more structure. Acme's Mid-Market team has started a small group that focuses on healthcare customers. " +
        "In Add unit, Daniel types its name, Healthcare Pod.",
      parent:
        "He sets Parent unit to Mid-Market, so the pod sits inside the Mid-Market team. Leaving it on Top level would make it a team of its own.",
      sector:
        "Country can stay on Any. Under Industry / sector, he types Healthcare, and selects Add unit.",
      result:
        "Healthcare Pod is added, tucked in beneath Mid-Market, with a green Healthcare tag. " +
        "You can also add several units in one go, by separating their names with commas.",
      edit:
        "Every unit can be changed later, under Edit. Daniel opens Edit on Mid-Market. " +
        "The Parent unit list here leaves out Mid-Market itself and the units inside it, so a team can never end up inside its own sub-team.",
      country:
        "Daniel sets the country to United States, and selects Save unit.",
      saved:
        "Mid-Market now shows United States, and so does Healthcare Pod, marked inherited, because a sub-unit takes its country from the unit above it, unless you give it one of its own.",
    },
  },
  {
    id: "scene-3",
    title: "Placing Accounts in a Unit",
    card: "Placing Accounts in a Unit",
    beats: {
      go:
        "A unit becomes useful once accounts are placed in it. Redwood Clinics is a healthcare customer, so Daniel opens Accounts, and selects Redwood Clinics.",
      header:
        "The line under its name shows the owner, Aisha Patel, and the internal unit, Mid-Market.",
      edit:
        "Daniel selects Edit account. The internal business unit is set here, separately from the customer account hierarchy above it. " +
        "He picks Healthcare Pod, and selects Save.",
      saved:
        "Saved, and the internal unit now reads Healthcare Pod. The owner hasn't changed: Aisha still looks after Redwood Clinics.",
      rollup:
        "Back on Roles & Business Units, Healthcare Pod now has one account. Mid-Market shows two of its own, and three including sub-units, because a unit always counts everything inside it.",
      dashboard:
        "The same roll-up runs through reporting. On the Dashboard, the panel for health and risk by internal business unit lists Healthcare Pod right under Mid-Market.",
      filter:
        "And when Daniel filters the Dashboard to Mid-Market, it covers three accounts: Mid-Market, including its sub-units.",
    },
  },
  {
    id: "scene-4",
    title: "Roles: Your Job Titles",
    card: "Roles: Your Job Titles",
    beats: {
      open:
        "Now for roles. Daniel goes back to Roles & Business Units, and down to the Roles list.",
      add:
        "Acme is creating two new positions. Daniel types Team Lead, a comma, and Onboarding Specialist, and selects Add.",
      added:
        "Both roles are added, ready to pick for anyone in Users & Access.",
      rename:
        "A role can be renamed at any time. Acme now calls its interns CS Associates, so Daniel changes CS Intern to CS Associate, and selects Rename. " +
        "Everyone who held the old name, like Reb Dol, now shows the new one.",
      delete:
        "Delete asks for a second click before anything happens. Daniel leaves it, so nothing is removed. " +
        "Deleting a role or a unit never deletes people or accounts: it only clears that label from them, and a deleted unit's sub-units move up a level.",
      filter:
        "So where do roles show up? In filters. On Accounts, Any owner role can be set to CSM, to list the accounts looked after by Acme's CSMs.",
      result:
        "Six accounts, from Marcus and Aisha. A role is a label for sorting and reporting. It doesn't change what anyone can see.",
    },
  },
  {
    id: "scene-5",
    title: "Business Units & Who Sees What",
    card: "Business Units & Who Sees What",
    beats: {
      open:
        "Business units can also open up access. Marcus Webb, from the Enterprise team, is going to help out the Mid-Market team. " +
        "Daniel opens Users & Access, and selects Marcus.",
      extra:
        "Under Additional access, Extra Business Units lists every unit, sub-units included. Granting a parent unit also covers every unit inside it.",
      grant:
        "Daniel selects Mid-Market, and selects Save additional access.",
      saved:
        "Saved: one business unit. Every change like this is recorded in the Company Audit Log.",
      signout:
        "Let's see it from Marcus's side. Daniel signs out, and Marcus signs in.",
      accounts:
        "Marcus isn't a Company Admin, so there's no admin menu. His Accounts list now shows six accounts: his own three in Enterprise, " +
        "and the three in Mid-Market, including Redwood Clinics in the Healthcare Pod, which came with Mid-Market automatically.",
      wrap:
        "That's Roles & Business Units. Set up your own job titles and teams once, nest teams as deep as you need, place accounts in them, " +
        "and use them to report, to filter, and to share access, while each customer's own company structure stays separate, on the account.",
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
    .replace(/ \/ /g, " or ")
    .replace(/ & /g, " and ");
