# Health Rules module: narration script

Voice: Microsoft Edge neural TTS, en-US-JennyNeural at -9% speaking rate. Demo data: Acme Cloud Corp (fictional), signed in as Daniel Ortiz (Company Admin).

Edit the lines in `narration.mjs` (not this file), then rebuild; only changed lines are re-voiced. Times are positions in `module-health-rules.mp4`.

## Scene 1: Signing In & Reading the Health Rules (0:00.0 to 2:15.0)

**intro** · 0:02.2  
Welcome back to Retentia. In this module, we'll look at Health Rules: the plain checks that turn your metrics into a health score for every customer. As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.

**login** · 0:24.0  
We'll sign in as Daniel Ortiz, a Company Admin, because Health Rules is a Company Admin page. Daniel types his work email and his password, and selects Sign in.

**open** · 0:40.3  
In the left-hand menu, under Company Admin, Daniel selects Health Rules.

**header** · 0:47.0  
The line at the top explains the whole system. Every account starts at one hundred points. Each rule that fires adds or takes away points. A score of seventy or more is Green, forty or more is Amber, and anything lower is Red.

**header2** · 1:05.3  
A rule can also raise a flag, which forces an account to Amber or Red whatever its score. And missing data never fires a condition, so an empty metric can't count against a customer.

**list** · 1:19.4  
Acme has six rules today. Each row shows the rule's name, and underneath, exactly what it checks, how many points it's worth, and any flag. On the right, you can see how many accounts it fires on right now.

**example** · 1:36.0  
Take the first one, Renewal at risk. It fires when the renewal is ninety days away or less, and at the same time adoption is under fifty percent, or sentiment is At-Risk or Detractor. It takes away thirty points and flags the account Red, and it fires on three accounts.

**others** · 1:57.8  
The others are simpler, with one check each: low adoption, negative sentiment, an NPS below zero, two or more open escalations, and no engaged executive sponsor.

### Transition card · 01 · Building a New Rule (2:14.4 to 2:18.3, music swells)

## Scene 2: Building a New Rule (2:17.7 to 4:46.2)

**why** · 2:19.0  
Let's build a new rule. Acme wants an early warning when adoption is under sixty-five percent, together with either an open escalation or an NPS below twenty-five.

**name** · 2:32.4  
In New rule, Daniel types a name, Adoption slipping with warning signs.

**points** · 2:39.0  
Points sets how much the rule is worth. A minus number takes points away, and a plus number adds them, so a rule can reward good news too. Daniel enters minus fifteen.

**flag** · 2:53.3  
Under Flag, he chooses Flag Amber, so any account this rule catches is shown as Amber at least. Active stays ticked.

**first** · 3:04.1  
Now the conditions. Match is set to AND, meaning all of the following must be true. The first condition is already Adoption. For a number, the rule can check less than, greater than, equal to, between, and so on.

**first2** · 3:23.6  
Daniel keeps less than, and types sixty-five.

**nested** · 3:29.5  
For the either-or part, he selects plus nested group. A nested group flips to OR, meaning any one of its conditions is enough. Its first condition becomes Open Escalations, greater than or equal to one, which catches any account with at least one problem still open.

**second** · 3:52.2  
Plus condition adds a second line inside the group: NPS, less than twenty-five, for customers who are only lukewarm about the product.

**read** · 4:03.0  
Read from the top, the rule says: adoption under sixty-five percent, and either an open escalation or an NPS under twenty-five. The line under the builder sums up the result: minus fifteen points, plus the flag.

**save** · 4:20.0  
Daniel selects Add rule. Retentia checks the rule first, so a missing name or number is pointed out instead of saved.

**saved** · 4:29.9  
The rule is saved, and all seven account scores are recalculated straight away. The new rule joins the list, written out in the same plain form, and it already fires on four accounts.

### Transition card · 02 · How Rules Change Scores (4:45.6 to 4:49.5, music swells)

## Scene 3: How Rules Change Scores (4:48.9 to 6:02.3)

**list** · 4:50.3  
So what did that change? Daniel opens Accounts. Tidewater Energy was Green, at one hundred. It's now Amber, at eighty-five.

**others** · 5:02.9  
Media Scale isn't affected. Its adoption is low, but it has no open escalations and a high NPS, so the either-or part of the rule isn't met.

**open** · 5:15.3  
Daniel selects Tidewater Energy to see why.

**explain** · 5:20.0  
Health score explained shows the working. The account starts at one hundred, and the new rule fired, taking away fifteen points, with the exact condition written underneath. That leaves a final score of eighty-five.

**band** · 5:36.3  
Eighty-five is in the Green band. But the rule's Amber flag outranks the band, so the status is Amber. Every account page shows this same breakdown, so anyone can see exactly why a customer has the score it has.

**history** · 5:52.6  
Score history keeps track as well: each time a score or status changes, a new entry is added.

### Transition card · 03 · Editing, Pausing & Removing Rules (6:01.7 to 6:05.7, music swells)

## Scene 4: Editing, Pausing & Removing Rules (6:05.1 to 7:48.6)

**back** · 6:06.4  
Rules can be changed at any time. Back in Health Rules, Daniel decides the new rule should cost points, but not change the colour on its own.

**edit** · 6:17.9  
He selects Edit. The same builder opens right inside the row, with everything filled in.

**change** · 6:26.1  
He sets Flag to No flag, and selects Save rule. Every score is recalculated again, and the row now ends at minus fifteen points, with no flag.

**pause** · 6:38.6  
Deactivate pauses a rule without losing it. It stays in the list, greyed out and marked inactive, but it no longer counts towards any score, so it now fires on no accounts. Activate would bring it straight back.

**delete** · 6:55.3  
To remove a rule for good, Delete asks for a second click first, and Daniel clicks again. The rule is gone, and the scores are recalculated once more.

**audit** · 7:07.5  
Every rule you save, pause, or delete is also recorded in the Company Audit Log.

**recalc** · 7:14.5  
At the top, Recalculate All Scores re-scores every account on demand. Daniel selects it, and Retentia confirms that seven accounts were recalculated.

**wrap** · 7:26.8  
That's Health Rules. Each rule is a plain check on your metrics, worth some points, with an optional flag, and every account page shows exactly which rules fired. The starting score and the Green and Amber cut-offs are set on Scoring & Schedule, the next page in the menu.

### Outro card · Module complete (7:48.0 to 7:51.9, music swells)

### Blank #0F172A slate (7:50.9 to 7:53.9, music fades out)
