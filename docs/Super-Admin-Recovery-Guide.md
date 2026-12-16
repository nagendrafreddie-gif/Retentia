# Getting the Super Admin back in

A plain-language guide for when the Super Admin can't sign in to Retentia. You don't need to be technical, but you do need to be at the computer that runs Retentia (the server). For safety, these fixes can't be done from the website.

## First, which problem do you have?

| What you see | What happened | What to do |
|---|---|---|
| "Too many failed sign-in attempts ... sign-in is paused for 15 minutes" | You typed the wrong password 5 times. | Wait 15 minutes and try again, or use **option 1** below to unlock now. |
| The password is wrong and you don't remember it | You forgot the password. | **Option 2** |
| The password works, but you can't get the 6-digit code | Your phone or Google Authenticator was lost, reset or replaced. | **Option 3** |
| Both of the above | Both | **Option 4** |

## How to fix it (about 2 minutes)

1. On the Retentia server, open File Explorer and go to the `retentia\scripts` folder. On Nick's PC that's `C:\Users\NAGENDRA PRASAD\cs-health-platform\retentia\scripts`.
2. Double-click **Recover-Super-Admin.cmd**. A blue or black window opens.
   - If Windows shows "Windows protected your PC", click **More info** and then **Run anyway**. The file is part of Retentia.
3. The window shows four choices. Type the number that matches your problem (1, 2, 3 or 4) and press **Enter**.
4. Read what it says:
   - **Option 1** just unlocks your account. Sign in with your normal password.
   - **Options 2 and 4** show a **one-time password** such as `Reset-AbC123xYz-7!`. Copy it or write it down now: it is shown only once.
   - **Options 3 and 4** remove the old authenticator. At your next sign-in, Retentia shows a new setup key.
5. Press **Enter** to close the window.
6. Open Retentia in your browser (for example http://localhost:3000) and sign in:
   - If you got a one-time password, use it. Retentia then asks you to choose a new password of your own.
   - If you reset the authenticator, open Google Authenticator on your phone, tap **+**, choose **Enter a setup key**, type your Super Admin e-mail as the account name, type the key shown on the screen (spaces don't matter) and keep **Time based** selected. Then type the 6-digit code the app shows.

Every recovery signs the Super Admin out on all devices and is recorded in the **Platform Audit Log** (it shows as `auth.recovery...`), so you can always see when it was used.

## If it doesn't work

- **"Node.js was not found"**: this computer isn't the Retentia server, or Node.js was moved. Run it on the server, or ask your IT contact.
- **"There is more than one Super Admin"**: your IT contact can run it for a specific person: `node scripts\recover-superadmin.mjs password their@email.com`.
- **The one-time password is refused**: type it exactly, including the capital letters, `-` and `!`. Or run option 2 again to get a new one.

## Avoid getting locked out next time

- When you set up Google Authenticator, also write down the **setup key** Retentia shows and keep it somewhere safe, such as a locked drawer or a password manager. It lets you add Retentia to a new phone without this guide.
- Keep your password in a password manager.
- Sign in at least once a month so you notice any problem early.

## For IT: what the tool does

`scripts/recover-superadmin.mjs <unlock|password|authenticator|all> [email]` runs against `data/retentia.db`, or `RETENTIA_DB_PATH` if that is set. It does the following:

- Clears the sign-in lock on that e-mail, and any per-address lock (20 wrong tries from one computer).
- With `password` or `all`: sets a random one-time password (bcrypt-hashed, never stored in plain text or written to a file) and forces a password change at the next sign-in.
- With `authenticator` or `all`: clears the TOTP secret, so the next sign-in shows a new setup key.
- Always: deletes that user's sessions and writes an `auth.recovery.<mode>` entry to the Platform Audit Log.

It works while the app is running. The older `scripts/reset-superadmin-mfa.mjs` still works and does the same as `authenticator`.
