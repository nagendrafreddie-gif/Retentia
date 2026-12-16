"""Read a filled-in observation tracker back and list what needs attention.

Usage:  python docs/observations/read_observations.py <tracker.xlsx> [--json out.json]
Picks rows whose Test status is 'Has observation' or 'Blocked', or that have text in
Observation. Reads by header name, so inserted rows and reordered columns are fine.
"""
import json
import sys

from openpyxl import load_workbook

KEEP = {"Has observation", "Blocked"}


def read(path):
    ws = load_workbook(path, data_only=True)["Observations"]
    rows = ws.iter_rows(values_only=True)
    head = [str(h).strip() if h else "" for h in next(rows)]
    out, last_static = [], {}
    for i, vals in enumerate(rows, 2):
        r = {h: (v.strip() if isinstance(v, str) else v) for h, v in zip(head, vals) if h}
        if any(r.get(k) for k in ("Company", "User Name", "Module")):
            last_static = r
        if not (r.get("Test status") in KEEP or r.get("Observation")):
            continue
        for k in ("Company", "User Name", "User Email", "User profile (role)", "Module", "Sub module", "Page"):
            if not r.get(k) and last_static.get(k):  # inserted row with blank grey cells: inherit from row above
                r[k] = last_static[k]
        r["_row"] = i
        out.append(r)
    return out


if __name__ == "__main__":
    items = read(sys.argv[1])
    if "--json" in sys.argv:
        with open(sys.argv[sys.argv.index("--json") + 1], "w", encoding="utf-8") as fh:
            json.dump(items, fh, indent=2, default=str)
    for r in items:
        print(f"[{r.get('ID') or 'NEW row ' + str(r['_row'])}] {r.get('Severity') or '-'} | {r.get('Category') or '-'} | "
              f"{r.get('User Name')} ({r.get('User profile (role)')}) | {r.get('Module')} > {r.get('Sub module')}\n"
              f"    {r.get('Observation') or '(no text; status ' + str(r.get('Test status')) + ')'}")
    print(f"\n{len(items)} item(s)")
