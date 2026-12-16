# Metric Registry module: narration script

Voice: Microsoft Edge neural TTS, en-US-JennyNeural at -9% speaking rate. Demo data: Acme Cloud Corp (fictional), signed in as Daniel Ortiz (Company Admin).

Edit the lines in `narration.mjs` (not this file), then rebuild; only changed lines are re-voiced. Times are positions in `module-metric-registry.mp4`.

## Scene 1: Signing In & Touring the Metric Registry (0:00.0 to 2:08.3)

**intro** · 0:02.2  
Welcome back to Retentia. In this module, we'll look at the Metric Registry: the list of signals your company tracks for every customer, like product usage, survey scores, and how soon a renewal is due. As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.

**login** · 0:28.1  
We'll sign in as Daniel Ortiz, a Company Admin, because the Metric Registry is a Company Admin page. Daniel types his work email and his password, and selects Sign in.

**open** · 0:45.3  
In the left-hand menu, under Company Admin, Daniel selects Metric Registry.

**header** · 0:52.3  
The line at the top sums it up. These are the signals your company tracks, and they decide which columns you can import, what your health rules can check, what each account page shows, and what goes into the Excel template.

**list** · 1:08.0  
Acme tracks six metrics today. Each row shows the metric's name and a short description, its format, whether it's a measured number or a judgement call, which direction is good, and who's allowed to update it.

**formats** · 1:23.3  
Adoption is a percentage. Days to Renewal, NPS, and Open Escalations are plain numbers. Customer Sentiment is a dropdown with five choices, listed from best to worst, and Executive Sponsor Engaged is a simple yes or no.

**direction** · 1:42.3  
For most of them, higher is better. For Open Escalations, lower is better, because fewer open problems is good news.

**usage** · 1:52.6  
On the right, each metric shows how many values are stored for it, and how many health rules use it. Customer Sentiment, for example, has seven values, and two rules depend on it.

### Transition card · 01 · Adding a New Metric (2:07.7 to 2:11.7, music swells)

## Scene 2: Adding a New Metric (2:11.1 to 3:32.5)

**name** · 2:12.4  
Let's add a new metric. Acme wants to track how many of each customer's users have finished product training. In Add metric, Daniel types the name, Training Completion.

**type** · 2:26.4  
Type stays on Quantitative, because this is something you can measure.

**format** · 2:32.0  
Under Format / Unit, choosing Picklist / Dropdown opens a box for the allowed choices, listed from best to worst. Training Completion is a share of users, so Daniel picks Percentage instead.

**rest** · 2:48.3  
Goal direction stays on Higher is Better. Editable by stays on Data Import / Admin Only for now. Daniel adds a short description, and selects Add metric.

**result** · 3:04.3  
Training Completion is created, and it joins the bottom of the list, with no values and no rules yet.

**reorder** · 3:13.5  
The small arrows on the left change the order, and this order is the order metrics appear on every account page and in the Excel template. Daniel moves Training Completion up two places, next to the other numbers.

### Transition card · 02 · Editing & Protecting Metrics (3:31.9 to 3:35.9, music swells)

## Scene 3: Editing & Protecting Metrics (3:35.3 to 4:54.7)

**edit** · 3:36.6  
Any metric can be changed later. Acme has decided that its CSMs should keep Training Completion up to date themselves, so Daniel opens Edit on it.

**note** · 3:48.8  
The same fields come back, with one warning underneath: switching between a number format and a non-number format, like a dropdown, clears the values already stored for that metric.

**save** · 4:02.0  
Daniel sets Editable by to CSM & Manager Updatable, and selects Save metric.

**saved** · 4:09.3  
Saved, and every score is recalculated straight away. The row now reads CSM & Manager. Every metric you add, change, or delete is also recorded in the Company Audit Log.

**delete** · 4:24.0  
Now let's try to delete Customer Sentiment. Delete asks for a second click first, and Daniel clicks again.

**refused** · 4:33.3  
Retentia refuses, and names the two health rules that still use it, so a metric your scoring depends on can't disappear by accident. You'd edit or delete those rules first. A metric that no rule uses is removed on the second click, together with its stored values.

### Transition card · 03 · Metrics on Each Account (4:54.1 to 4:58.1, music swells)

## Scene 4: Metrics on Each Account (4:57.5 to 7:02.4)

**go** · 4:58.8  
So how do metrics work in practice? Daniel opens Accounts, and selects Redwood Clinics, a customer that's struggling.

**explain** · 5:08.9  
Its health score is zero, and Health score explained shows why. Every account starts at one hundred, and each rule that fires takes points away. Each rule is built from metrics. Negative sentiment fired because Customer Sentiment is Detractor.

**table** · 5:28.0  
Further down, the Metrics table lists all seven metrics in registry order, with each value, its format, and when it was last updated.

**pills** · 5:39.9  
The labels show who can update each one. The imported numbers are Import / Admin only, while Customer Sentiment, Executive Sponsor Engaged, and the new Training Completion are CSM & Manager updatable. Training Completion has no value yet, so it's marked Stale, a nudge to fill it in.

**update** · 6:01.7  
As an admin, Daniel can update any metric right here. A CSM could update only the ones marked CSM & Manager. Daniel has just heard from the clinic, so he selects update on Customer Sentiment, picks Neutral, adds a short note for the audit log, and selects Save.

**training** · 6:26.6  
He fills in Training Completion too: forty percent, and Save.

**saved** · 6:34.3  
Both values now show today's date and Daniel's name, and the Stale label is gone.

**result** · 6:41.0  
Back at the top, the score has been recalculated. Negative sentiment no longer fires, so Redwood Clinics moves from zero to fifteen. It's still red, because its renewal is close and few of its users are active, but the score now reflects the latest news.

### Transition card · 04 · Metrics Across Retentia (7:01.8 to 7:05.7, music swells)

## Scene 5: Metrics Across Retentia (7:05.1 to 8:32.9)

**rules** · 7:06.4  
Metrics are also the building blocks of health rules. Daniel opens Health Rules. In New rule, the IF list offers every metric in the registry, including Training Completion.

**numeric** · 7:21.6  
Pick a number metric, like Training Completion, and the rule can compare it: less than, greater than, between, and so on.

**picklist** · 7:34.3  
Pick a dropdown metric, like Customer Sentiment, and the rule offers equals or not equals, with the metric's own choices. Building rules has a module of its own, so Daniel leaves this one unsaved.

**import** · 7:51.3  
On Import Excel / CSV, the Download template button gives you a spreadsheet with one column for every metric, in registry order, plus a guide sheet with each metric's format and allowed values. When you import, your file's columns are matched to these same metrics, and a column that doesn't match yet can become a new metric right there.

**wrap** · 8:15.0  
That's the Metric Registry. Define each signal once, with its format, which direction is good, and who keeps it current, and Retentia uses it everywhere: on every account, in your health rules, and in your imports.

### Outro card · Module complete (8:32.3 to 8:36.2, music swells)

### Blank #0F172A slate (8:35.2 to 8:38.2, music fades out)
