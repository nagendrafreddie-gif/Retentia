# Accounts module: narration script

Voice: Microsoft Edge neural TTS, en-US-JennyNeural at -9% speaking rate. Demo data: Acme Cloud Corp (fictional), signed in as Daniel Ortiz (Company Admin).

Edit the lines in `narration.mjs` (not this file), then rebuild; only changed lines are re-voiced. Times are positions in `module-accounts.mp4`.

## Scene 1: Signing In & the Accounts List (0:00.0 to 1:50.0)

**intro** · 0:02.2  
Welcome back to Retentia. In this module, we'll explore Accounts: the page where you find every customer, see how healthy each one is, and keep their details up to date. As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.

**login** · 0:26.0  
We'll sign in as Daniel Ortiz, a Company Admin at Acme. Daniel types his work email and his password, and selects Sign in.

**open** · 0:40.3  
In the left-hand menu, Daniel selects Accounts.

**header** · 0:46.8  
The line under the title counts the accounts Daniel can see: seven. Company Admins see every account. Other team members see their own accounts, their team's accounts, and any they've been given access to.

**buttons** · 1:02.6  
At the top right are three buttons: Export, Recalculate All Scores, and New account. We'll use each of them in this module.

**table** · 1:13.2  
Each row is one customer account. You can see its health, its owner, the internal team it belongs to, and its renewal date. After that comes one column for every health metric your company tracks, such as Adoption, N P S, and Customer Sentiment.

**order** · 1:32.9  
The list is always sorted by risk. Red accounts come first, then Amber, then Green, and within each colour the lowest score is at the top. So the customers who need attention are never buried.

### Transition card · 01 · Finding the Right Accounts (1:49.4 to 1:53.3, music swells)

## Scene 2: Finding the Right Accounts (1:52.8 to 3:25.3)

**bar** · 1:54.1  
Above the table is one filter bar. You can search by name, and narrow the list by health status, owner, hierarchy type, internal team, renewal date, and the owner's role.

**search** · 2:08.1  
Daniel types media in the search box, and selects Filter.

**searchResult** · 2:15.7  
Two accounts have media in their name. The line under the title now says two accounts. Daniel selects Clear to start again.

**combo** · 2:26.4  
Filters can be combined. Daniel chooses Red as the status, and Aisha Patel as the owner, then selects Filter.

**comboResult** · 2:41.1  
These are Aisha's two Red accounts: the customers she should look at first.

**export** · 2:48.5  
Export downloads exactly the rows you are looking at, as an Excel file, with every metric included. Daniel selects Export, and the file arrives straight away.

**renewal** · 3:01.3  
Daniel clears the filters again, and chooses Renewing within thirty days.

**renewalResult** · 3:10.9  
Only Redwood Clinics renews in the next thirty days, and it's Red. That's a renewal to act on this week. Daniel selects Clear to see all seven again.

### Transition card · 02 · Reading an Account's Health Score (3:24.8 to 3:28.7, music swells)

## Scene 3: Reading an Account's Health Score (3:28.1 to 5:13.5)

**open** · 3:29.4  
Daniel selects Lumen Edu Group to open its account record.

**header** · 3:34.8  
Under the name you can see the owner, the internal team, and the renewal date, with the number of days left.

**explained** · 3:42.9  
The Health score explained panel shows exactly how the score was worked out, so there's no guesswork. Every account starts at one hundred points.

**rule** · 3:53.9  
Then every health rule that applies is listed with its points. Here, one rule fired: renewal at risk, minus thirty points. The line below it shows the exact reason: the renewal is within ninety days, and adoption is under fifty percent.

**final** · 4:13.1  
That leaves a final score of seventy. Seventy is still in the Green band, but this rule also raises a Red flag, and a flag always wins. So the account's status is Red.

**history** · 4:28.5  
On the right, Score history shows how the account has moved over the past weeks: Green at one hundred, then eighty-five, and now Red at seventy.

**metrics** · 4:40.1  
Below that is every metric for this account: its value, its type, who is allowed to change it, and when it was last updated. These values came in through a data import.

**who** · 4:53.3  
Some fields can be updated by the account's own team, such as Customer Sentiment. Others, such as Adoption, come from imports and can only be changed by a Company Admin. If a hand-entered field isn't refreshed for a while, it gets an amber Stale tag.

### Transition card · 03 · Updating an Account (5:12.9 to 5:16.9, music swells)

## Scene 4: Updating an Account (5:16.3 to 6:24.8)

**intro** · 5:17.6  
Let's update a value and watch the score respond. Lumen has just finished a round of training, and adoption has gone up. Daniel selects update next to Adoption.

**value** · 5:30.9  
He replaces forty-four with fifty-five.

**note** · 5:35.5  
The note box is optional, and it's kept in the audit log. Daniel writes: training sessions completed. Then he selects Save.

**saved** · 5:47.5  
Retentia confirms the update, and recalculates the score straight away.

**result** · 5:54.4  
Adoption is now above fifty percent, so the renewal rule no longer applies. No rules fired, and Lumen Edu Group is back to Green, at one hundred.

**historyNew** · 6:07.0  
Score history has a new line at the top for today's change.

**audit** · 6:12.3  
And at the bottom of the page, the Account audit log records who changed what, when, and why, including Daniel's note.

### Transition card · 04 · Building a Customer Family (6:24.2 to 6:28.1, music swells)

## Scene 5: Building a Customer Family (6:27.5 to 9:30.1)

**intro** · 6:28.9  
Many customers are groups, with a head office and regional offices that each sign their own contract. Retentia handles this with Parent and Child accounts. Polaris Media's head office already has an account. Let's add two of its regional offices.

**parent** · 6:48.0  
First, Daniel opens Polaris Media and selects Edit account. In the Customer account hierarchy section, he types Geography as the way its child accounts are grouped. Then he selects Save.

**parentSaved** · 7:03.5  
Saved. Daniel closes the form and goes back to Accounts, then selects New account.

**name** · 7:14.6  
He types the name: Polaris Media Germany.

**child** · 7:19.4  
Under Customer account hierarchy, he chooses Child account, and picks Polaris Media as the parent.

**inherit** · 7:27.9  
Notice the owner. Retentia has filled in Aisha Patel automatically, because she looks after the parent account. A child account starts with the parent's owner.

**segment** · 7:40.6  
For the segment, he types Germany. He sets the internal team to Mid-Market, and picks a renewal date. Days to Renewal is filled in for him.

**values** · 7:54.1  
Then he enters the first health values: adoption at thirty-five percent, Positive sentiment, an engaged executive sponsor, and annual recurring revenue of one hundred and twenty thousand dollars. He selects Save.

**created** · 8:13.8  
The new account opens. The banner at the top says it's part of Polaris Media, in the Germany segment. Adoption under forty triggers the low adoption rule, so it starts Amber, at eighty.

**second** · 8:28.9  
Daniel adds the UK office the same way. He selects New account, types Polaris Media UK, makes it a child of Polaris Media, and types United Kingdom as its segment.

**exception** · 8:48.8  
This time he changes the owner to Reb Dol, a team member based in the UK. Retentia points out that this is an exception: the owner differs from the parent's, and Aisha will still see this account.

**secondValues** · 9:02.4  
He sets the internal team and a renewal date, then the first values: adoption at seventy-two percent, Positive sentiment, and annual recurring revenue of eighty-five thousand dollars. Then he selects Save.

**secondCreated** · 9:20.8  
The new account's banner carries an Exception CSM tag, so the different owner is never missed.

### Transition card · 05 · Viewing the Family Roll-Up (9:29.5 to 9:33.5, music swells)

## Scene 6: Viewing the Family Roll-Up (9:32.9 to 11:42.5)

**open** · 9:34.2  
Daniel selects Polaris Media in the banner to open the parent account.

**tiles** · 9:40.1  
A parent account has a Family Roll-Up section. It adds up the whole family: Polaris Media plus its two offices.

**arr** · 9:50.1  
Combined annual recurring revenue is five hundred and fifteen thousand dollars, split between the head office and its children.

**health** · 9:59.4  
Family health is weighted by revenue, so bigger contracts count for more: Green at ninety-five, with two Green accounts and one Amber.

**renewal** · 10:09.6  
The earliest family renewal is the UK office, and the last tile lists every owner across the family.

**slices** · 10:17.9  
Below the tiles, the child accounts can be sliced by segment, or by health. Daniel selects United Kingdom, then All, and then Amber, which shows the German office that needs help with adoption.

**list** · 10:32.8  
Back on the Accounts list, the family is easy to spot. Polaris Media carries a Parent tag with its number of children, and each child sits right under it, showing its segment and any exception owner.

**hier** · 10:47.8  
The hierarchy filter can show just Parent accounts, Child accounts, or standalone ones. Daniel chooses Child accounts.

**family** · 11:05.9  
And now that a family exists, a Parent family filter appears too. Daniel clears the filters, chooses the Polaris Media family, and selects Filter.

**rollup** · 11:27.1  
Finally, Show Family Roll-Up adds a column with each family's combined revenue and its count of Green, Amber, and Red accounts. Each account is still counted only once in the totals.

### Transition card · 06 · Handing Over & Housekeeping (11:41.9 to 11:45.9, music swells)

## Scene 7: Handing Over & Housekeeping (11:45.3 to 13:49.6)

**handover** · 11:46.6  
Accounts change hands. Aisha is moving to a new team, so Daniel hands the Polaris Media family to Marcus Webb. He opens Polaris Media and selects Edit account.

**owner** · 12:01.1  
He changes the owner to Marcus Webb.

**cascade** · 12:06.0  
A new tick box appears: also update the child accounts that share the old owner. Children with a different, exception owner are left alone. Daniel keeps it ticked, and selects Save.

**cascadeResult** · 12:20.5  
Two changes are saved. Daniel closes the form. In the child table, the German office has moved to Marcus with its parent, while the UK office stays with Reb Dol.

**recalc** · 12:34.3  
If health rules or scoring settings change, Recalculate All Scores re-scores every account in the company at once. Daniel goes back to Accounts and selects it.

**recalcResult** · 12:47.6  
Retentia confirms that all nine accounts were recalculated.

**delete** · 12:53.0  
Last, deleting. Suppose the UK office has closed and its contract has ended. Daniel opens Polaris Media UK and selects Delete. To prevent accidents, the button asks him to click again to confirm, and he does.

**deleted** · 13:11.5  
The account and its values are removed, and Daniel is taken back to the Accounts list, where Polaris Media now has one child. Only Company Admins can delete accounts.

**wrap** · 13:24.7  
That's Accounts. You can find any customer with search and filters, export what you see, read exactly why each score is what it is, update values with a note, group customers into Parent and Child families with a combined roll-up, and hand accounts over without losing track. Every one of these changes is written to the audit log.

### Outro card · Module complete (13:49.0 to 13:52.9, music swells)

### Blank #0F172A slate (13:51.9 to 13:54.9, music fades out)
