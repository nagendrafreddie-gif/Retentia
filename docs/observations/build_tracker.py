"""Build the Retentia hands-on observation tracker (Excel).

Reads users, companies, roles and account ownership READ-ONLY from data/retentia.db
and writes docs/observations/Retentia-Observation-Tracker.xlsx.
Never writes passwords: the Users sheet only says where a sign-in credential lives.

Run:  python docs/observations/build_tracker.py   (from the retentia folder)
"""
import os
import sqlite3
from datetime import date

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DB = os.path.join(ROOT, "data", "retentia.db")
OUT = os.path.join(os.path.dirname(__file__), "Retentia-Observation-Tracker.xlsx")
APP = "http://localhost:3000"

CATEGORIES = ["Bug", "UI/UX", "Data accuracy", "Access/Security", "Enhancement"]
SEVERITIES = ["Critical", "High", "Medium", "Low"]
TEST_STATUS = ["Not tested", "Pass", "Has observation", "Blocked", "Skipped"]
FIX_STATUS = ["Open", "In progress", "Fixed - please retest", "Verified", "Won't fix", "Need info"]

# ---- module catalogue: (module, sub module, path, what to check) -------------------------
SIGN_IN = [
    ("Sign-in", "Login page", "/login", "Email + password sign-in; wrong-password message; lockout after repeated failures"),
    ("Sign-in", "Set new password (first sign-in)", "/set-password", "Forced change after the one-time password; password-policy messages"),
    ("Sign-in", "Session & sign out", "-", "Signed out after 10 idle minutes; Sign out link; Back button after sign-out"),
]
SUPER_ADMIN = [
    ("Sign-in", "Authenticator (MFA) set-up & code", "/mfa", "QR enrolment, 6-digit code, wrong / reused code"),
    ("Companies", "Company list", "/platform", "All companies listed with status, plan and seats"),
    ("Companies", "Onboard a new company", "/platform", "Create company + first Company Admin; validation messages"),
    ("Company detail", "Company profile & plan", "/platform/tenants/[id]", "Edit name, plan tier, seat limit"),
    ("Company detail", "Company Admins (add, reset password, disable)", "/platform/tenants/[id]", "Add admin, reset password, enable/disable"),
    ("Company detail", "Suspend / reactivate company", "/platform/tenants/[id]", "Suspended company's users cannot sign in; reactivate restores"),
    ("Platform Audit Log", "Log view", "/platform/audit", "Every platform action recorded with who / when / what"),
    ("Platform Settings", "Brand & Super Admin identity", "/platform/settings", "Rename product / domain; change Super Admin login email"),
    ("Platform Settings", "Change password", "/platform/settings", "Current password check; policy messages"),
]
WORKSPACE = [
    ("Overview", "KPI tiles", "/w", "Counts match the accounts this user should see; each tile opens a filtered list"),
    ("Overview", "Top risks", "/w", "Red/Amber accounts in view only; link to action report"),
    ("Overview", "By internal business unit", "/w", "Units and counts match the user's scope"),
    ("Dashboard", "Filters & KPI row", "/w/dashboard", "Business-unit filter, account count, updated time"),
    ("Dashboard", "Portfolio health distribution", "/w/dashboard", "Green / Amber / Red split adds up to accounts in view"),
    ("Dashboard", "Health & risk by internal business unit", "/w/dashboard", "Parent units include sub-units; clicking opens accounts"),
    ("Dashboard", "Renewal pipeline & risk horizon", "/w/dashboard", "Renewals bucketed by days; overdue / no-date note"),
    ("Dashboard", "Average health score trend", "/w/dashboard", "12-week line; threshold lines at Green / Amber"),
    ("Dashboard", "Top fired early-warning drivers", "/w/dashboard", "Rule names and counts look right"),
    ("Dashboard", "Regional / country breakdown", "/w/dashboard", "Countries inherited from business units"),
    ("Dashboard", "Top parent account families", "/w/dashboard", "Parent + child roll-up, ARR figures"),
    ("Dashboard", "Print / PDF", "/w/dashboard", "Print layout is clean, nothing cut off"),
    ("Accounts", "Account list, search & filters", "/w/accounts", "Only accounts in scope; search, status, renewal, unit, hierarchy filters"),
    ("Accounts", "Export .xlsx", "/w/accounts", "Export matches the filtered list on screen"),
    ("Accounts", "Account detail: header & health score explained", "/w/accounts/[id]", "Owner, unit, renewal; score breakdown adds up"),
    ("Accounts", "Account detail: score history", "/w/accounts/[id]", "History chart and values"),
    ("Accounts", "Account detail: metrics", "/w/accounts/[id]", "Metric values, stale flags, updating a manual value"),
    ("Accounts", "Account detail: account audit log", "/w/accounts/[id]", "Changes to this account are listed"),
    ("Accounts", "Account detail: family roll-up & child accounts", "/w/accounts/[id]", "Parent/child figures; child-only view hides the parent's family"),
    ("Accounts", "Open an account outside my scope (URL)", "/w/accounts/[id]", "Typing another account's id in the URL must be refused"),
    ("Digest & Action Report", "Red / Amber accounts and score drops", "/w/digest", "Accounts and drops in this user's visibility"),
    ("Digest & Action Report", "Upcoming renewals", "/w/digest", "Renewal window matches company setting"),
    ("Digest & Action Report", "Stale manual fields", "/w/digest", "Stale-days setting respected"),
    ("Digest & Action Report", "Export .xlsx / .csv", "/w/digest", "Files open and match the screen"),
    ("My profile", "Personal & employment details", "/w/profile", "Edit and save; header updates"),
    ("My profile", "Avatar", "/w/profile", "Pick / change avatar; shows in header"),
    ("My profile", "Change password", "/w/profile", "Current password check; policy messages"),
]
MANAGER = [
    ("Accounts", "Create account (+ New account)", "/w/accounts", "Owner list, parent account, unit, metrics in the form"),
    ("Accounts", "Edit account / reassign owner / parent", "/w/accounts/[id]", "Edit saves; cascade to children; audit entry written"),
]
ADMIN = [
    ("Accounts", "Recalculate all scores", "/w/accounts", "Scores refresh; time taken; audit entry"),
    ("Accounts", "Delete account", "/w/accounts/[id]", "Confirmation; account and children handled"),
    ("Import Excel / CSV", "Download .xlsx template", "/w/admin/import", "Template columns match metric registry"),
    ("Import Excel / CSV", "Upload & map columns", "/w/admin/import", "Column mapping, parent/child columns, preview"),
    ("Import Excel / CSV", "Import result & errors", "/w/admin/import", "Created / updated counts, row-level errors"),
    ("Users & Access", "User list", "/w/admin/users", "All users, roles, status, seats used"),
    ("Users & Access", "Add user", "/w/admin/users", "Role, unit, reports-to, temporary password flow"),
    ("Users & Access", "Reporting hierarchy", "/w/admin/users", "Tree matches reporting lines"),
    ("Users & Access", "User detail: profile & reporting line", "/w/admin/users/[id]", "Edit, disable, reset password"),
    ("Users & Access", "User detail: additional access (cross-scope)", "/w/admin/users/[id]", "Grant unit / account; user then sees it"),
    ("Users & Access", "User detail: offboarding / transfer book", "/w/admin/users/[id]", "Reassign accounts and direct reports"),
    ("Roles & Business Units", "Roles", "/w/admin/org", "Add / rename / delete roles; used in dropdowns"),
    ("Roles & Business Units", "Internal business units / teams", "/w/admin/org", "Parent units, country, sector, inheritance"),
    ("Metric Registry", "Add metric", "/w/admin/metrics", "Types, units, manual vs imported"),
    ("Metric Registry", "Metrics list & edit", "/w/admin/metrics", "Edit / delete; effect on rules and template"),
    ("Health Rules", "New rule (rule builder)", "/w/admin/rules", "Conditions, deductions, flags"),
    ("Health Rules", "Rules list & edit", "/w/admin/rules", "Enable/disable, edit, effect on scores"),
    ("Scoring & Schedule", "Digest & Action Report schedule", "/w/admin/settings", "Daily / weekly / monthly saves"),
    ("Scoring & Schedule", "Score bands", "/w/admin/settings", "Base score, Green / Amber thresholds, renewal & stale days"),
    ("Company Audit Log", "Log view", "/w/admin/audit", "User, config, account and metric changes listed"),
]
ORDER = {m: i for i, m in enumerate(dict.fromkeys(
    [r[0] for r in SIGN_IN + SUPER_ADMIN + WORKSPACE + MANAGER + ADMIN]))}


def rows_for(ws_rows):
    """Keep module order stable: group by module in catalogue order."""
    return sorted(ws_rows, key=lambda r: ORDER[r[0]])


def load():
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    tenants = {r["id"]: dict(r) for r in con.execute("SELECT id, name, status FROM tenants")}
    users = [dict(r) for r in con.execute(
        """SELECT u.id, u.tenant_id, u.email, u.name, u.is_super_admin sa, u.is_company_admin ca, u.status,
                  r.name role, b.name bu, m.name mgr, u.reports_to
           FROM users u LEFT JOIN roles r ON r.id = u.role_id LEFT JOIN business_units b ON b.id = u.bu_id
           LEFT JOIN users m ON m.id = u.reports_to
           ORDER BY u.tenant_id IS NOT NULL, u.tenant_id, u.is_company_admin DESC, u.id""")]
    accounts = [dict(r) for r in con.execute("SELECT id, tenant_id, owner_id, bu_id, parent_account_id FROM accounts")]
    bus = [dict(r) for r in con.execute("SELECT id, parent_bu_id FROM business_units")]
    grants = [dict(r) for r in con.execute(
        "SELECT g.user_id, b.id bu_id, b.name FROM user_bu_grants g JOIN business_units b ON b.id = g.bu_id")]
    acct_grants = [dict(r) for r in con.execute("SELECT user_id, account_id FROM user_account_grants")]
    con.close()
    return tenants, users, accounts, bus, grants, acct_grants


def scope_text(u, users, accounts, bus, grants, acct_grants, tenants):
    """Mirror lib/scope.ts: what this user should see."""
    if u["sa"]:
        return "Platform console: every company. Can inspect any workspace as admin."
    t = u["tenant_id"]
    total = sum(1 for a in accounts if a["tenant_id"] == t)
    if u["ca"]:
        return f"Whole company: all {total} account(s) (Company Admin)."
    sub, frontier = {u["id"]}, [u["id"]]
    while frontier:
        nxt = [x["id"] for x in users if x["reports_to"] in frontier and x["tenant_id"] == t and x["id"] not in sub]
        sub.update(nxt)
        frontier = nxt
    gb = {g["bu_id"] for g in grants if g["user_id"] == u["id"]}
    changed = True
    while changed:
        add = {b["id"] for b in bus if b["parent_bu_id"] in gb} - gb
        changed = bool(add)
        gb |= add
    ga = {g["account_id"] for g in acct_grants if g["user_id"] == u["id"]}
    owned_parents = {a["id"] for a in accounts if a["tenant_id"] == t and a["owner_id"] in sub}
    vis = [a for a in accounts if a["tenant_id"] == t and (
        a["owner_id"] in sub or a["bu_id"] in gb or a["id"] in ga or a["parent_account_id"] in owned_parents)]
    own = sum(1 for a in accounts if a["owner_id"] == u["id"])
    team = [x["name"] for x in users if x["id"] in sub and x["id"] != u["id"]]
    parts = [f"{len(vis)} of {total} account(s)"]
    if own:
        parts.append(f"owns {own}")
    if team:
        parts.append("team: " + ", ".join(team))
    extra = sorted({g["name"] for g in grants if g["user_id"] == u["id"]})
    if extra:
        parts.append("extra unit access: " + ", ".join(extra))
    return "; ".join(parts) + "."


def otp_emails():
    d = os.path.join(ROOT, "data")
    emails = set()
    for f in os.listdir(d):
        if f.startswith("one-time-passwords-") and f.endswith(".txt"):
            with open(os.path.join(d, f), encoding="utf-8") as fh:
                for line in fh:
                    first = line.split("\t")[0].strip()
                    if "@" in first and " " not in first:
                        emails.add(first.lower())  # email only; password column is never read
    return emails


def profile(u):
    if u["sa"]:
        return "Super Admin"
    bits = [u["role"]] if u["role"] else []
    if u["ca"]:
        bits.append("Company Admin")
    return " + ".join(bits) or "(no role)"


# ---- styling helpers -----------------------------------------------------------------------
HEAD_FILL = PatternFill("solid", fgColor="1F3A5F")
HEAD_FONT = Font(bold=True, color="FFFFFF")
STATIC_FILL = PatternFill("solid", fgColor="F2F4F7")
INPUT_FILL = PatternFill("solid", fgColor="FFFBEA")
CLAUDE_FILL = PatternFill("solid", fgColor="EAF3FF")
BAND_FILL = PatternFill("solid", fgColor="E6EAF0")
THIN = Side(style="thin", color="D0D5DD")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical="top")


def header(ws, cols, widths, fills=None):
    ws.append(cols)
    for i, w in enumerate(widths, 1):
        c = ws.cell(row=1, column=i)
        c.fill = (fills or {}).get(i, HEAD_FILL)
        c.font = HEAD_FONT
        c.alignment = Alignment(wrap_text=True, vertical="center")
        c.border = BOX
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.row_dimensions[1].height = 32
    ws.freeze_panes = "A2"


def main():
    tenants, users, accounts, bus, grants, acct_grants = load()
    otp = otp_emails()
    users = [u for u in users if u["status"] == "active"]
    wb = Workbook()

    # ---------------- How to use ----------------
    hw = wb.active
    hw.title = "How to use"
    hw.column_dimensions["A"].width = 110
    lines = [
        ("Retentia hands-on observation tracker", Font(bold=True, size=14)),
        (f"Built {date.today().isoformat()} from the live database ({len(users)} active users, {len(tenants)} companies). App: {APP}", Font(italic=True, color="555555")),
        ("", None),
        ("1. Pick a user on the 'Users' sheet and sign in as them. The Credentials column says where the password is; no passwords are stored in this file.", None),
        ("2. On the 'Observations' sheet, filter column C (User Name) to that user. Each row is one screen or feature that user can reach.", None),
        ("3. For each row set 'Test status': Pass if fine, Has observation if not, Blocked if you could not reach it.", None),
        ("4. For an observation fill the yellow cells: Category, Severity, Observation. Steps / Expected / Actual / Screenshot help me reproduce it faster.", None),
        ("5. Two or more observations on the same screen: insert a row right below, copy the grey cells (Company to Page), and leave the ID blank. I will number it.", None),
        ("6. Something that fits no row (for example a cross-user issue): add a row at the bottom, Module = 'General'.", None),
        ("7. Screenshots: save them as <ID>.png (for example OBS-0042.png) and put the name in 'Screenshot ref'. Upload them with the sheet.", None),
        ("8. When done, upload the file back in this thread. I read every row whose Test status is 'Has observation' or that has text in Observation, fix it, then set Status and Claude notes (blue columns).", None),
        ("", None),
        ("Colours: grey = prefilled, please do not edit; yellow = yours; blue = mine.", Font(bold=True)),
        ("Please keep the column headers and sheet names as they are: that is how I read the file back.", None),
        ("", None),
        ("Category: Bug (something broken), UI/UX (works but confusing or ugly), Data accuracy (wrong numbers / wrong accounts),", None),
        ("          Access/Security (user sees or can do something they should not, or cannot do what they should), Enhancement (idea).", None),
        ("Severity: Critical (blocks use or leaks data), High (major feature wrong), Medium (workaround exists), Low (cosmetic).", None),
        ("Status (mine): Open, In progress, Fixed - please retest, Verified (after your retest), Won't fix, Need info.", None),
        ("", None),
        ("The 'Expected scope' column on the Users sheet says which accounts each user should see. Use it to judge Data accuracy and Access/Security.", None),
        ("Sign-in: one-time passwords force a new password at first sign-in. The Super Admin also has to set up an authenticator app (MFA).", None),
        ("A security fix is in progress; if a one-time password no longer works, tell me and I will check the latest file.", None),
    ]
    for text, font in lines:
        hw.append([text])
        if font:
            hw.cell(row=hw.max_row, column=1).font = font

    # ---------------- Users ----------------
    us = wb.create_sheet("Users")
    ucols = ["Company", "User Name", "Email (sign-in)", "User profile (role)", "Company Admin?", "Internal unit", "Reports to",
             "Expected scope", "Credentials", "Modules", "Rows"]
    header(us, ucols, [18, 20, 32, 28, 10, 14, 16, 60, 44, 60, 7])
    us.auto_filter.ref = "A1:K1"

    # ---------------- Observations ----------------
    ob = wb.create_sheet("Observations")
    cols = ["ID", "Company", "User Name", "User Email", "User profile (role)", "Module", "Sub module", "Page", "What to check",
            "Test status", "Category", "Severity", "Observation", "Steps to reproduce", "Expected", "Actual", "Screenshot ref",
            "Status", "Claude notes"]
    widths = [10, 16, 17, 26, 22, 20, 34, 22, 44, 15, 15, 11, 50, 40, 30, 30, 16, 18, 40]
    yellow, blue = range(10, 18), range(18, 20)
    hfill = {i: PatternFill("solid", fgColor="8A6D00") for i in yellow}
    hfill.update({i: PatternFill("solid", fgColor="1D5FAF") for i in blue})
    header(ob, cols, widths, hfill)

    n = 0
    for ui, u in enumerate(users):
        t = tenants.get(u["tenant_id"])
        company = t["name"] if t else "Platform"
        manages = any(x["reports_to"] == u["id"] for x in users)
        if u["sa"]:
            inspect = [
                ("Inspect workspace", f"Inspect {tn['name']} (banner, admin view, exit)", "/platform/tenants/[id]",
                 "Amber banner; full admin view; actions logged in Platform Audit Log; Exit returns to console")
                for tn in tenants.values()]
            # Login, MFA, first-password, session; then console; inspect before audit so its entries can be checked
            cat = SIGN_IN[:1] + SUPER_ADMIN[:1] + SIGN_IN[1:] + SUPER_ADMIN[1:6] + inspect + SUPER_ADMIN[6:]
        else:
            cat = rows_for(SIGN_IN + WORKSPACE + (MANAGER if (manages or u["ca"]) else []) + (ADMIN if u["ca"] else []))
        for mod, sub, path, check in cat:
            n += 1
            ob.append([f"OBS-{n:04d}", company, u["name"], u["email"], profile(u), mod, sub, path, check,
                       "Not tested", None, None, None, None, None, None, None, None, None])
            r = ob.max_row
            for c in range(1, 20):
                cell = ob.cell(row=r, column=c)
                cell.alignment = WRAP
                cell.border = BOX
                cell.fill = INPUT_FILL if c in yellow else CLAUDE_FILL if c in blue else (BAND_FILL if ui % 2 else STATIC_FILL)
        mods = list(dict.fromkeys(m for m, *_ in cat))
        cred = ("One-time password in retentia\\data\\one-time-passwords-*.txt (forced change at first sign-in)"
                if u["email"].lower() in otp else "Not rotated: the password you already use for this account")
        us.append([company, u["name"], u["email"], profile(u), "Yes" if u["ca"] or u["sa"] else "No", u["bu"] or "-",
                   u["mgr"] or "-", scope_text(u, users, accounts, bus, grants, acct_grants, tenants), cred,
                   ", ".join(mods), len(cat)])
        for c in range(1, 12):
            us.cell(row=us.max_row, column=c).alignment = WRAP
            us.cell(row=us.max_row, column=c).border = BOX

    last = ob.max_row + 300  # room for extra rows Nick inserts
    ob.auto_filter.ref = f"A1:S{ob.max_row}"
    ob.freeze_panes = "D2"

    # ---------------- Lists + dropdowns ----------------
    ls = wb.create_sheet("Lists")
    for ci, (title, vals) in enumerate([("Test status", TEST_STATUS), ("Category", CATEGORIES),
                                        ("Severity", SEVERITIES), ("Status", FIX_STATUS)], 1):
        ls.cell(row=1, column=ci, value=title).font = Font(bold=True)
        for ri, v in enumerate(vals, 2):
            ls.cell(row=ri, column=ci, value=v)
        ls.column_dimensions[get_column_letter(ci)].width = 22
    for col, lc, cnt in [("J", "A", len(TEST_STATUS)), ("K", "B", len(CATEGORIES)),
                         ("L", "C", len(SEVERITIES)), ("R", "D", len(FIX_STATUS))]:
        dv = DataValidation(type="list", formula1=f"=Lists!${lc}$2:${lc}${cnt + 1}", allow_blank=True,
                            showErrorMessage=True, errorTitle="Pick from the list",
                            error="Please choose a value from the dropdown.")
        ob.add_data_validation(dv)
        dv.add(f"{col}2:{col}{last}")

    # ---------------- Progress ----------------
    pg = wb.create_sheet("Progress")
    header(pg, ["Company", "User Name", "Rows", "Tested", "Pass", "Has observation", "Blocked", "Open for Claude"],
           [18, 20, 8, 8, 8, 15, 9, 15])
    rng = f"Observations!$C$2:$C${last}"
    st = f"Observations!$J$2:$J${last}"
    for i, u in enumerate(users, 2):
        t = tenants.get(u["tenant_id"])
        pg.append([t["name"] if t else "Platform", u["name"],
                   f'=COUNTIF({rng},B{i})',
                   f'=C{i}-COUNTIFS({rng},B{i},{st},"Not tested")',
                   f'=COUNTIFS({rng},B{i},{st},"Pass")',
                   f'=COUNTIFS({rng},B{i},{st},"Has observation")',
                   f'=COUNTIFS({rng},B{i},{st},"Blocked")',
                   f'=COUNTIFS({rng},B{i},Observations!$M$2:$M${last},"<>",Observations!$R$2:$R${last},"<>Verified")'])
    tr = len(users) + 2
    pg.append(["Total", None] + [f"=SUM({get_column_letter(c)}2:{get_column_letter(c)}{tr - 1})" for c in range(3, 9)])
    for c in range(1, 9):
        pg.cell(row=tr, column=c).font = Font(bold=True)

    wb.move_sheet("Progress", offset=-2)  # How to use, Users, Progress, Observations, Lists
    wb.save(OUT)
    print(f"wrote {OUT}: {len(users)} users, {n} rows")


if __name__ == "__main__":
    main()
