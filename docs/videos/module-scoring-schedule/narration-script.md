# Scoring & Schedule module: narration script

Voice: Microsoft Edge neural TTS, en-US-JennyNeural at -9% speaking rate. Demo data: Acme Cloud Corp (fictional), signed in as Daniel Ortiz (Company Admin).

Edit the lines in `narration.mjs` (not this file), then rebuild; only changed lines are re-voiced. Times are positions in `module-scoring-schedule.mp4`.

## Scene 1: Signing In & Reading the Page (0:00.0 to 1:56.8)

**intro** · 0:02.2  
Welcome back to Retentia. In this module, we'll look at Scoring & Schedule: the page that sets where every health score starts, where the Green, Amber and Red lines sit, and the time windows behind your Digest & Action Report. As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.

**login** · 0:29.8  
We'll sign in as Daniel Ortiz, a Company Admin, because Scoring & Schedule is a Company Admin page. Daniel types his work email and his password, and selects Sign in.

**open** · 0:46.9  
In the left-hand menu, under Company Admin, Daniel selects Scoring & Schedule. It sits right below Health Rules, because the two work together.

**header** · 0:58.5  
Under the title, you can see the company, its plan, and its number of seats. Those are managed by the platform owner, so here they're for reference only.

**layout** · 1:10.4  
The page has two boxes. The first, Digest & Action Report schedule, holds the time windows for your report. The second, Score bands, holds the numbers every health score is built on. One button at the bottom, Save & recalculate, saves both boxes together.

**honest** · 1:31.4  
One thing to know up front: nothing here runs on a timer in the background. Retentia recalculates scores the moment something changes, such as an import, an updated metric, a rule, or these settings. And as the note in the first box says, in this version the report lives inside the app: nothing is emailed or sent to Slack yet.

### Transition card · 01 · Setting the Score Bands (1:56.2 to 2:00.2, music swells)

## Scene 2: Setting the Score Bands (1:59.6 to 3:27.2)

**base** · 2:00.9  
Let's start with Score bands. Starting base score is where every account begins, before any rule adds or takes away points. Acme uses one hundred.

**bands** · 2:13.8  
Green at or above is the line for a healthy customer, seventy here. Amber at or above is the line for a customer to watch, forty here. Anything below that is Red. These are the same numbers you saw at the top of the Health Rules page.

**check** · 2:31.9  
Retentia checks the numbers before it saves them. Watch what happens if Daniel sets Amber to eighty, above the Green line, and selects Save & recalculate.

**error** · 2:44.0  
The save is refused, with a clear message: the Amber line must be at or below the Green line. Nothing is saved, and the boxes go back to the saved values.

**change** · 2:56.6  
Now a real change. Acme decides that a brand-new customer shouldn't start with a perfect score, so Daniel sets the starting base score to ninety.

**save** · 3:08.1  
He selects Save & recalculate. Retentia saves the settings, and recalculates every account's score straight away.

**audit** · 3:18.0  
Each save is also recorded in the Company Audit Log, with the new values and who made the change.

### Transition card · 02 · Seeing the Effect on Scores (3:26.6 to 3:30.6, music swells)

## Scene 3: Seeing the Effect on Scores (3:30.0 to 4:41.3)

**list** · 3:31.3  
So what changed? Daniel opens Accounts. Every account now starts ten points lower. Granite Peak Bank, Polaris Media and Tidewater Energy are at ninety, and still Green.

**others** · 3:47.2  
Media Scale is down to seventy, and Lumen Edu Group to sixty. The two accounts already at zero can't go any lower.

**open** · 3:57.4  
Daniel selects Lumen Edu Group to see the working.

**explain** · 4:02.4  
Health score explained now starts at ninety. One rule fired, Renewal at risk, taking away thirty points. That leaves a final score of sixty.

**band** · 4:15.1  
The line underneath uses the score bands from Scoring & Schedule. Sixty is below the Green line of seventy, so the score band is Amber. But the rule's Red flag outranks the band, so the status stays Red.

**history** · 4:31.1  
Score history has a new entry for today, from seventy down to sixty, because a score change is always kept.

### Transition card · 03 · The Report Schedule & Time Windows (4:40.7 to 4:44.7, music swells)

## Scene 4: The Report Schedule & Time Windows (4:44.1 to 7:29.2)

**back** · 4:45.4  
Now the first box. Daniel goes back to Scoring & Schedule.

**cadence** · 4:52.6  
Reporting cadence can be Daily, Weekly or Monthly. It doesn't send anything on a timer. It sets how far back the Digest & Action Report looks when it compares scores: one day, seven days, or thirty days. Daniel chooses Daily.

**renewal** · 5:14.9  
Upcoming renewal window decides how many days ahead counts as an upcoming renewal, in the Digest, on the Overview page, and in the Accounts filter. Health rules keep their own number of days. Daniel changes it from ninety to one hundred and eighty.

**stale** · 5:33.3  
Manual field is stale after marks a hand-entered field as out of date when nobody has updated it for this many days. Acme keeps thirty.

**save** · 5:44.2  
Daniel selects Save & recalculate, and the settings are saved. Reloading the page shows the new values: Daily, and one hundred and eighty days.

**digest** · 5:56.6  
Daniel opens Digest & Action Report. The top line now says Daily report, with changes since this time yesterday.

**drops** · 6:06.7  
Because every score just moved down by ten, the first table shows each account's score now, its score at the start of the day, and the change. Media Scale shows no baseline, because it has no score from a day ago to compare with.

**renewals** · 6:23.3  
The renewals box now looks one hundred and eighty days ahead, so Tidewater Energy, renewing in about five months, joins the list: four renewals instead of three.

**fresh** · 6:35.7  
The third section lists hand-entered fields not updated in thirty days. Acme's sample data is fresh, so it's empty.

**restore** · 6:45.6  
Finally, Daniel puts Acme's settings back: Weekly, ninety days, and a starting score of one hundred. He saves again, and every score returns to where it started. After a reload, the page shows the original settings.

**wrap** · 7:04.6  
That's Scoring & Schedule. The score bands set where every score starts and where Green, Amber and Red begin, and the schedule sets the time windows of your Digest. Every save recalculates all scores at once, and is recorded in the Company Audit Log, the next page in the menu.

### Outro card · Module complete (7:28.6 to 7:32.5, music swells)

### Blank #0F172A slate (7:31.5 to 7:34.5, music fades out)
