# Company Audit Log module: narration script

Voice: Microsoft Edge neural TTS, en-US-JennyNeural at -9% speaking rate. Demo data: Acme Cloud Corp (fictional), signed in as Daniel Ortiz (Company Admin).

Edit the lines in `narration.mjs` (not this file), then rebuild; only changed lines are re-voiced. Times are positions in `module-company-audit-log.mp4`.

## Scene 1: Signing In & Opening the Log (0:00.0 to 1:16.6)

**intro** · 0:02.2  
Welcome back to Retentia. In this module, we'll look at the Company Audit Log: the page that keeps a written record of every change made in your company's workspace, who made it, and when. As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.

**login** · 0:26.4  
We'll sign in as Daniel Ortiz, a Company Admin, because only Company Admins can open the audit log. Daniel types his work email and his password, and selects Sign in.

**open** · 0:42.3  
In the left-hand menu, under Company Admin, Daniel selects Company Audit Log. It's the last page in the menu.

**header** · 0:52.2  
The line under the title says what is kept here: changes to users, settings, accounts and metrics in this workspace. The page shows the latest five hundred entries.

**layout** · 1:05.3  
There's a search box at the top, and below it, one table. Each row is one change, with the newest at the top.

### Transition card · 01 · Reading an Entry (1:16.0 to 1:20.0, music swells)

## Scene 2: Reading an Entry (1:19.4 to 2:54.0)

**columns** · 1:20.7  
Every row answers the same questions. When the change was made. Who made it, shown by their email address. Which customer account it was about, if any. A short name for the action. And the details of what changed.

**top** · 1:39.8  
The top row is Daniel himself: he changed his own profile picture. Below it, he gave the new team member Reb Dol access to the Small-Medium business unit.

**account** · 1:52.2  
When a change is about one customer account, its name appears in the Account column as a link. Here, Daniel created a new account, Media Scale, and the details list every starting value he entered.

**admin** · 2:07.0  
Further down, you can see Daniel recalculating all scores, adding a user, a role and a business unit, and changing his own password. The log only says that the password was changed. The password itself is never written down.

**super** · 2:24.8  
Some rows carry an amber tag: Super Admin, inspecting. These are changes the platform owner made while looking inside Acme's workspace, such as resetting Marcus Webb's password, so even their work is on the record.

**imports** · 2:40.8  
And here is the original data import: one entry for the whole file, then one entry for each account it created, listing every value that came in.

### Transition card · 02 · Searching the Log (2:53.4 to 2:57.3, music swells)

## Scene 3: Searching the Log (2:56.7 to 3:53.2)

**box** · 2:58.0  
With hundreds of entries, the search box helps you find what you need. It looks in the action, the details, and the user's email address.

**password** · 3:11.7  
Daniel types the word password, and selects Search.

**passwordResult** · 3:17.2  
Three entries are left: Daniel and Marcus each changing their own password, and the platform owner resetting Marcus's.

**superadmin** · 3:26.4  
Now Daniel searches for superadmin, part of the platform owner's email address.

**superResult** · 3:33.2  
Every remaining row is a change the platform owner made inside Acme's workspace, each with the amber tag.

**clear** · 3:42.3  
To see everything again, Daniel clears the box, and selects Search.

### Transition card · 03 · Watching a Change Appear (3:52.6 to 3:56.5, music swells)

## Scene 4: Watching a Change Appear (3:55.9 to 5:05.2)

**go** · 3:57.2  
Now let's see a new entry arrive. Daniel opens Accounts, and selects Polaris Media.

**field** · 4:05.3  
Customer Sentiment is a hand-entered field. Polaris Media is marked as an Advocate, and Daniel selects update next to it.

**pick** · 4:15.5  
After a quarterly review call, Daniel changes the sentiment to Positive.

**note** · 4:22.7  
The note box says it's kept in the audit log, so he adds a short reason: the customer is happy, but asked about pricing. Then he selects Save.

**saved** · 4:34.6  
Retentia confirms the update. Positive doesn't trigger any health rule, so Polaris Media stays Green at one hundred.

**back** · 4:44.7  
Daniel goes back to the Company Audit Log.

**entry** · 4:49.0  
The change is already at the top. Daniel is the actor, Polaris Media is the account, the action is a metric update, and the details show Advocate changing to Positive, followed by his note.

### Transition card · 04 · Following One Account's History (5:04.6 to 5:08.6, music swells)

## Scene 5: Following One Account's History (5:08.0 to 6:39.6)

**link** · 5:09.3  
The account name is a link. Daniel selects Polaris Media to follow it.

**section** · 5:16.4  
At the bottom of every account page is the Account audit log: the same entries, for this one account only. Today's change sits above the original import.

**undo** · 5:29.6  
This was only a demonstration, so Daniel puts things back the same way. He selects update next to Customer Sentiment, chooses Advocate again, types a short note saying why, and selects Save. Retentia confirms the update.

**undoEntry** · 5:50.3  
Putting a value back is a change too, so it gets its own entry straight away. Nothing is ever overwritten or removed.

**log** · 5:59.9  
Back in the Company Audit Log, both of today's changes are at the top, in the order they happened.

**wrap** · 6:07.4  
That's the Company Audit Log. Every change made in Retentia, by your team or by the platform owner, is written down with who, when, which account, and exactly what changed. The log is read-only, so no one can edit or delete an entry. It records changes, not sign-ins or page views, and in this version there is one search box, with no date filters or export.

### Outro card · Module complete (6:39.0 to 6:43.0, music swells)

### Blank #0F172A slate (6:42.0 to 6:44.9, music fades out)
