# Roles & Business Units module: narration script

Voice: Microsoft Edge neural TTS, en-US-JennyNeural at -9% speaking rate. Demo data: Acme Cloud Corp (fictional), signed in as Daniel Ortiz (Company Admin); Marcus Webb (CSM) signs in at the end.

Edit the lines in `narration.mjs` (not this file), then rebuild; only changed lines are re-voiced. Times are positions in `module-roles-business-units.mp4`.

## Scene 1: Signing In & Touring Roles & Business Units (0:00.0 to 2:00.8)

**intro** · 0:02.2  
Welcome back to Retentia. In this module, we'll look at Roles & Business Units: the place where you describe your own company, with the job titles your people hold and the internal teams they work in. As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.

**login** · 0:27.1  
We'll sign in as Daniel Ortiz, a Company Admin, because setting up roles and teams is a Company Admin task. Daniel types his work email and his password, and selects Sign in.

**open** · 0:44.7  
In the left-hand menu, under Company Admin, Daniel selects Roles & Business Units.

**header** · 0:52.3  
This page holds two lists. Business units are your own internal teams, and roles are your own job titles. Whatever you set up here fills the dropdowns across Retentia: on each person, on each account, in the importer, and in the filters.

**units** · 1:10.8  
Acme has three business units today: Enterprise, Mid-Market, and Small-Medium. Next to each one, you can see how many people belong to it, and how many customer accounts it looks after.

**note** · 1:25.1  
One thing to keep clear: business units describe your own company, not your customers. If a customer has a parent company with branches of its own, that's a parent and child account hierarchy, which you set on the account itself, under Accounts. This blue note is a reminder of exactly that.

**roles** · 1:46.1  
Further down are Acme's four roles: CS Intern, CSM, Executive / CXO, and VP of Customer Success, each with the number of people who hold it.

### Transition card · 01 · Building Out Your Teams (2:00.2 to 2:04.2, music swells)

## Scene 2: Building Out Your Teams (2:03.6 to 3:28.6)

**form** · 2:04.9  
Let's give Acme a little more structure. Acme's Mid-Market team has started a small group that focuses on healthcare customers. In Add unit, Daniel types its name, Healthcare Pod.

**parent** · 2:19.6  
He sets Parent unit to Mid-Market, so the pod sits inside the Mid-Market team. Leaving it on Top level would make it a team of its own.

**sector** · 2:30.3  
Country can stay on Any. Under Industry / sector, he types Healthcare, and selects Add unit.

**result** · 2:39.1  
Healthcare Pod is added, tucked in beneath Mid-Market, with a green Healthcare tag. You can also add several units in one go, by separating their names with commas.

**edit** · 2:52.0  
Every unit can be changed later, under Edit. Daniel opens Edit on Mid-Market. The Parent unit list here leaves out Mid-Market itself and the units inside it, so a team can never end up inside its own sub-team.

**country** · 3:08.5  
Daniel sets the country to United States, and selects Save unit.

**saved** · 3:14.6  
Mid-Market now shows United States, and so does Healthcare Pod, marked inherited, because a sub-unit takes its country from the unit above it, unless you give it one of its own.

### Transition card · 02 · Placing Accounts in a Unit (3:28.0 to 3:32.0, music swells)

## Scene 3: Placing Accounts in a Unit (3:31.4 to 5:01.7)

**go** · 3:32.7  
A unit becomes useful once accounts are placed in it. Redwood Clinics is a healthcare customer, so Daniel opens Accounts, and selects Redwood Clinics.

**header** · 3:44.9  
The line under its name shows the owner, Aisha Patel, and the internal unit, Mid-Market.

**edit** · 3:52.7  
Daniel selects Edit account. The internal business unit is set here, separately from the customer account hierarchy above it. He picks Healthcare Pod, and selects Save.

**saved** · 4:09.9  
Saved, and the internal unit now reads Healthcare Pod. The owner hasn't changed: Aisha still looks after Redwood Clinics.

**rollup** · 4:20.5  
Back on Roles & Business Units, Healthcare Pod now has one account. Mid-Market shows two of its own, and three including sub-units, because a unit always counts everything inside it.

**dashboard** · 4:34.6  
The same roll-up runs through reporting. On the Dashboard, the panel for health and risk by internal business unit lists Healthcare Pod right under Mid-Market.

**filter** · 4:48.3  
And when Daniel filters the Dashboard to Mid-Market, it covers three accounts: Mid-Market, including its sub-units.

### Transition card · 03 · Roles: Your Job Titles (5:01.1 to 5:05.1, music swells)

## Scene 4: Roles: Your Job Titles (5:04.5 to 6:34.2)

**open** · 5:05.8  
Now for roles. Daniel goes back to Roles & Business Units, and down to the Roles list.

**add** · 5:14.1  
Acme is creating two new positions. Daniel types Team Lead, a comma, and Onboarding Specialist, and selects Add.

**added** · 5:24.7  
Both roles are added, ready to pick for anyone in Users & Access.

**rename** · 5:30.8  
A role can be renamed at any time. Acme now calls its interns CS Associates, so Daniel changes CS Intern to CS Associate, and selects Rename. Everyone who held the old name, like Reb Dol, now shows the new one.

**delete** · 5:48.6  
Delete asks for a second click before anything happens. Daniel leaves it, so nothing is removed. Deleting a role or a unit never deletes people or accounts: it only clears that label from them, and a deleted unit's sub-units move up a level.

**filter** · 6:07.3  
So where do roles show up? In filters. On Accounts, Any owner role can be set to CSM, to list the accounts looked after by Acme's CSMs.

**result** · 6:21.2  
Six accounts, from Marcus and Aisha. A role is a label for sorting and reporting. It doesn't change what anyone can see.

### Transition card · 04 · Business Units & Who Sees What (6:33.6 to 6:37.6, music swells)

## Scene 5: Business Units & Who Sees What (6:37.0 to 8:14.9)

**open** · 6:38.3  
Business units can also open up access. Marcus Webb, from the Enterprise team, is going to help out the Mid-Market team. Daniel opens Users & Access, and selects Marcus.

**extra** · 6:54.3  
Under Additional access, Extra Business Units lists every unit, sub-units included. Granting a parent unit also covers every unit inside it.

**grant** · 7:06.3  
Daniel selects Mid-Market, and selects Save additional access.

**saved** · 7:12.2  
Saved: one business unit. Every change like this is recorded in the Company Audit Log.

**signout** · 7:20.4  
Let's see it from Marcus's side. Daniel signs out, and Marcus signs in.

**accounts** · 7:36.1  
Marcus isn't a Company Admin, so there's no admin menu. His Accounts list now shows six accounts: his own three in Enterprise, and the three in Mid-Market, including Redwood Clinics in the Healthcare Pod, which came with Mid-Market automatically.

**wrap** · 7:54.1  
That's Roles & Business Units. Set up your own job titles and teams once, nest teams as deep as you need, place accounts in them, and use them to report, to filter, and to share access, while each customer's own company structure stays separate, on the account.

### Outro card · Module complete (8:14.3 to 8:18.2, music swells)

### Blank #0F172A slate (8:17.2 to 8:20.2, music fades out)
