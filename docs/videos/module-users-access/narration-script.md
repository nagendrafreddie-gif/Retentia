# Users & Access module: narration script

Voice: Microsoft Edge neural TTS, en-US-JennyNeural at -9% speaking rate. Demo data: Acme Cloud Corp (fictional), signed in as Daniel Ortiz (Company Admin); new user Priya Shah, leaver Aisha Patel.

Edit the lines in `narration.mjs` (not this file), then rebuild; only changed lines are re-voiced. Times are positions in `module-users-access.mp4`.

## Scene 1: Signing In & Touring Users & Access (0:00.0 to 2:06.5)

**intro** · 0:02.2  
Welcome back to Retentia. In this module, we'll look at Users & Access: how you add the people on your team, decide what each of them can see, and hand over their customers when someone moves on. As always, everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.

**login** · 0:27.2  
We'll sign in as Daniel Ortiz, a Company Admin, because managing people is a Company Admin task. Daniel types his work email and his password, and selects Sign in.

**open** · 0:42.9  
In the left-hand menu, under Company Admin, Daniel selects Users & Access.

**seats** · 0:50.2  
At the top, Retentia shows how many seats are in use: seven of the twenty that Acme's Growth plan includes. Only active people take up a seat.

**tree** · 1:01.8  
Further down is the reporting hierarchy, which shows who reports to whom. Thomas Grant, the executive, sits at the top. Elena Park, who leads customer success, reports to him, and three team members report to her: Aisha Patel, Marcus Webb, and Reb Dol.

**badges** · 1:22.7  
Daniel and Rachel Kim carry the Admin badge, which makes them Company Admins. On the right of each line, you can see how many accounts each person looks after, how many people report to them, and whether they've been given any extra access, like Reb here.

**rules** · 1:41.7  
This hierarchy matters, because it decides what people can see. Everyone sees the accounts they look after, plus every account looked after by the people below them, however many levels down. So Elena sees all of her team's accounts, and Thomas sees everything below him. Company Admins see the whole company.

### Transition card · 01 · Adding a New Team Member (2:05.9 to 2:09.9, music swells)

## Scene 2: Adding a New Team Member (2:09.3 to 3:34.4)

**form** · 2:10.6  
Let's add someone new. Acme has just hired Priya Shah. In Add user, Daniel types her name and her work email.

**role** · 2:22.6  
He picks her role, CSM, and her team, the Mid-Market business unit. A role is simply a job label that you set up under Roles & Business Units. It's handy for filtering, but it doesn't change what anyone can see.

**details** · 2:39.6  
He adds her job title and her country, and sets Reports to Elena Park, so Priya joins Elena's team. From now on, Elena will see Priya's accounts too.

**password** · 2:52.1  
The password can be left blank. Retentia then creates a strong temporary password that follows the company's password rules. Priya won't be a Company Admin, so that box stays unticked. Daniel selects Add user.

**result** · 3:09.8  
Priya is added, and her temporary password appears right here, ready to share with her. Seats in use go up to eight of twenty. If Acme ever reached its seat limit, Retentia would stop anyone new being added until the plan is raised.

**tree** · 3:27.2  
And in the hierarchy, Priya now appears under Elena Park.

### Transition card · 02 · Reporting Lines & Extra Access (3:33.8 to 3:37.8, music swells)

## Scene 3: Updating a Person's Details & Granting Extra Access (3:37.2 to 5:12.0)

**open** · 3:38.5  
Daniel selects Priya's name to open her page.

**header** · 3:43.3  
The line under her name sums up her access. She looks after no accounts yet, has no direct reports, and sees no accounts through the hierarchy. She's marked Active.

**buttons** · 3:57.3  
At the top right, Disable switches a person off without moving their customers, and Reset password gives them a new temporary password and signs them out everywhere.

**profile** · 4:08.8  
Profile & reporting line holds everything Daniel just entered, and any of it can be changed here later, including who she reports to. Retentia won't allow a loop, where someone ends up reporting to a member of their own team. Ticking Company Admin would give her the admin menu and every account in the company.

**extra** · 4:30.2  
Below that is Additional access. It adds access on top of a person's own accounts and team, for example to cover a colleague who's away. You can add whole business units, which also covers any units inside them, or pick specific accounts.

**grant** · 4:48.6  
Marcus Webb is going on leave, so Priya will cover one of his customers, Bluefin Logistics. Daniel selects it, and selects Save additional access.

**saved** · 5:00.9  
Saved: no business units, and one account. Every change on this page is recorded in the Company Audit Log.

### Transition card · 03 · Offboarding & Handing Over Customers (5:11.4 to 5:15.3, music swells)

## Scene 4: Offboarding: Handing Over a Book of Business (5:14.7 to 6:45.4)

**back** · 5:16.0  
Now, a different situation. Aisha Patel is leaving Acme, and Priya will take over her customers. Daniel goes back to Users & Access and opens Aisha's page.

**aisha** · 5:30.4  
Aisha looks after three accounts.

**offboard** · 5:34.4  
At the bottom is Offboarding. In one step, it moves every account a person looks after, and everyone who reports to them, to the person taking over.

**successor** · 5:46.4  
Daniel picks Priya Shah as the successor. Also move additional access is ticked, so any extra access Aisha had goes to Priya too. And Disable Aisha afterwards is ticked, so her sign-in stops working straight away, and her seat is freed.

**go** · 6:05.2  
Daniel selects Transfer & offboard.

**result** · 6:09.3  
Done. Three accounts have moved to Priya Shah, and Aisha has been disabled.

**list** · 6:16.8  
Back on Users & Access, Aisha is crossed out and marked Disabled. Priya now looks after three accounts and has one extra access, and seats in use are back to seven of twenty.

**audit** · 6:31.0  
The Company Audit Log records every step: the new user, the extra access, and the hand-over, with how many accounts moved, who received them, and who made the change.

### Transition card · 04 · Access Rules in Action (6:44.8 to 6:48.7, music swells)

## Scene 5: Seeing the Access Rules in Action (6:48.1 to 8:17.7)

**signout** · 6:49.4  
Finally, let's see these rules from Priya's side. Daniel signs out.

**login** · 6:57.0  
Priya signs in with her work email and the temporary password she was given. She can change it any time, in My profile.

**overview** · 7:09.2  
Priya isn't a Company Admin, so there's no Company Admin menu at all. Her Overview counts just four accounts: the three she took over from Aisha, and Bluefin Logistics, which she's covering for Marcus.

**accounts** · 7:24.7  
The Accounts list shows the same four, and nothing else in the company.

**blocked** · 7:30.8  
Even if Priya types the address of the Users & Access page directly, Retentia sends her straight back to her Overview.

**disabled** · 7:39.8  
Priya signs out. Now, Aisha tries to sign in with her old password.

**refused** · 7:51.2  
Retentia turns her away, because her user is disabled. Her customers are already safe with Priya.

**wrap** · 8:00.1  
That's Users & Access. Add people in seconds, place them in your reporting lines, give extra access exactly where it's needed, and hand over a whole book of customers in one step, with every change on the record.

### Outro card · Module complete (8:17.1 to 8:21.1, music swells)

### Blank #0F172A slate (8:20.1 to 8:23.0, music fades out)
