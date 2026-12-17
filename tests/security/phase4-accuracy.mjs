// PHASE 4: data accuracy. Black-box tests of the scoring engine through the real app (rules and values are set
// with the app's own actions, the score is read back from what the app stored and shows), import accuracy, and
// an independent re-implementation of the scoring spec that re-checks every stored score and explanation.
import path from "node:path";
import { APP, Client, Database, fd, PW, q, Suite, xlsxRows } from "./lib.mjs";

/** Independent implementation of the README scoring spec (not the app's code). */
export function expectedScore(tenant, rules, metrics, values) {
  const cmpNum = (x, c, a, b) => ({ "<": x < a, "<=": x <= a, ">": x > a, ">=": x >= a, "==": x === a, "!=": x !== a, between: x >= Math.min(a, b) && x <= Math.max(a, b) })[c];
  const ev = (n) => {
    if (n.type === "group") return n.children.length > 0 && (n.op === "AND" ? n.children.every(ev) : n.children.some(ev));
    const m = metrics.get(n.metricId), v = values.get(n.metricId);
    if (!m || !v) return false;
    if (["percent", "number", "currency"].includes(m.format)) {
      if (v.value_num == null || !Number.isFinite(Number(n.value))) return false;
      if (n.cmp === "between" && !Number.isFinite(Number(n.value2))) return false;
      return cmpNum(v.value_num, n.cmp, Number(n.value), Number(n.value2));
    }
    const actual = m.format === "boolean" ? (v.value_num == null ? null : v.value_num ? "yes" : "no") : v.value_text?.toLowerCase() ?? null;
    const exp = m.format === "boolean" ? (["yes", "true", "1"].includes(n.value.toLowerCase()) ? "yes" : "no") : n.value.toLowerCase();
    if (actual == null) return false;
    return n.cmp === "==" ? actual === exp : n.cmp === "!=" ? actual !== exp : false;
  };
  const rank = { green: 0, yellow: 1, red: 2 };
  let sum = 0, flag = null; const fired = [];
  for (const r of rules) { if (!r.active || r.kind === "score_drop") continue; const c = JSON.parse(r.condition_json); if (ev(c)) { fired.push(r.id); sum += r.points; if (r.flag !== "none" && (!flag || rank[r.flag] > rank[flag])) flag = r.flag; } }
  const raw = tenant.base_score + sum;
  const score = Math.max(0, Math.min(Math.max(100, tenant.base_score), raw));
  const band = score >= tenant.green_min ? "green" : score >= tenant.yellow_min ? "yellow" : "red";
  const status = flag && rank[flag] > rank[band] ? flag : band;
  return { score, raw, status, fired };
}

/** Re-checks every account in a database: stored score/status/explanation vs the independent implementation. */
export function sweep(dbPath) {
  const d = new Database(dbPath, { readonly: true });
  const out = { accounts: 0, unscored: 0, mismatch: [], explainMismatch: [] };
  for (const t of d.prepare("SELECT * FROM tenants").all()) {
    const metrics = new Map(d.prepare("SELECT * FROM metrics WHERE tenant_id = ?").all(t.id).map((m) => [m.id, m]));
    const rules = d.prepare("SELECT * FROM rules WHERE tenant_id = ? ORDER BY sort_order, id").all(t.id);
    for (const a of d.prepare("SELECT * FROM accounts WHERE tenant_id = ?").all(t.id)) {
      out.accounts++;
      if (a.score == null) { out.unscored++; continue; }
      const vals = new Map(d.prepare("SELECT metric_id, value_num, value_text FROM metric_values WHERE account_id = ?").all(a.id).map((v) => [v.metric_id, v]));
      const e = expectedScore(t, rules, metrics, vals);
      // score-drop (trend) rules give no points; while met, their flag can worsen the status like any flag
      { const rank = { green: 0, yellow: 1, red: 2 }; for (const tr of JSON.parse(a.explain_json)?.trend ?? []) if (tr.flag !== "none" && rank[tr.flag] > rank[e.status]) e.status = tr.flag; }
      if (e.score !== a.score || e.status !== a.status) out.mismatch.push({ tenant: t.name, account: a.name, stored: `${a.score} ${a.status}`, expected: `${e.score} ${e.status}`, scored_at: a.scored_at });
      const ex = JSON.parse(a.explain_json);
      const sum = ex.base + ex.fired.reduce((s, f) => s + f.points, 0);
      const clamped = Math.max(0, Math.min(Math.max(100, ex.base), sum));
      if (clamped !== ex.score || ex.score !== a.score || ex.status !== a.status || ex.rawScore !== sum) out.explainMismatch.push({ tenant: t.name, account: a.name, explain: `${ex.base}+${ex.fired.map((f) => f.points).join("+")}=${ex.score} ${ex.status}`, stored: `${a.score} ${a.status}` });
    }
  }
  d.close();
  return out;
}

export async function phase4(base, dbPath, S) {
  const t = new Suite("phase4-accuracy");
  { const d = new Database(dbPath); d.prepare("UPDATE users SET password_hash = (SELECT password_hash FROM users WHERE is_super_admin = 1)").run(); d.close(); }
  const sa = await Client.login(base, "superadmin@platform.io");
  await sa.action("createTenantAction", [null, fd({ name: "Pinecrest Software", plan_tier: "Growth", seat_limit: "10", admin_name: "Pia Admin", admin_email: "admin@pinecrest.demo", admin_password: PW })]);
  const T = q(dbPath, "SELECT id FROM tenants WHERE name = 'Pinecrest Software'")[0].id;
  const A = await Client.login(base, "admin@pinecrest.demo");
  for (const id of q(dbPath, "SELECT id FROM rules WHERE tenant_id = ?", T).map((x) => x.id)) await A.action("deleteRuleAction", [id]);
  for (const id of q(dbPath, "SELECT id FROM metrics WHERE tenant_id = ?", T).map((x) => x.id)) await A.action("deleteMetricAction", [id, null]);
  const mk = async (name, format, options = "") => { const r = await A.action("createMetricAction", [null, fd({ name, format, options, editable_by: "admin" })]); if (r.result?.error) throw new Error(r.result.error); return q(dbPath, "SELECT id FROM metrics WHERE tenant_id = ? AND name = ?", T, name)[0].id; };
  const P = await mk("Adoption %", "percent"), N = await mk("Tickets", "number"), C = await mk("ARR", "currency"), K = await mk("Tier", "picklist", "Gold, Silver, Bronze"), B = await mk("Sponsor Engaged", "boolean");
  await A.action("saveAccountAction", [null, null, fd({ name: "Lab Account" })]);
  const acc = q(dbPath, "SELECT id FROM accounts WHERE tenant_id = ? AND name = 'Lab Account'", T)[0].id;
  const settings = async (base_score = 100, green = 70, yellow = 40) => A.action("updateCompanySettingsAction", [null, fd({ report_schedule: "weekly", base_score: String(base_score), green_min: String(green), yellow_min: String(yellow), renewal_window_days: "90", stale_days: "30" })]);
  await settings();
  const setRules = async (rules) => {
    for (const id of q(dbPath, "SELECT id FROM rules WHERE tenant_id = ?", T).map((x) => x.id)) await A.action("deleteRuleAction", [id]);
    for (const [i, r] of rules.entries()) { const res = await A.action("saveRuleAction", [null, { name: r.name ?? `R${i}`, points: r.points ?? 0, flag: r.flag ?? "none", active: r.active ?? true, condition: r.cond }]); if (res.result?.error) throw new Error(res.result.error); }
  };
  const setVals = async (v) => {
    const form = { name: "Lab Account" };
    for (const [id, val] of [[P, v.P], [N, v.N], [C, v.C], [K, v.K], [B, v.B]]) form[`metric_${id}`] = val === undefined ? "" : String(val);
    const r = await A.action("saveAccountAction", [acc, null, fd(form)]);
    if (r.result?.error) throw new Error(r.result.error);
    await A.action("recalcAllAction", [null]);
    const row = q(dbPath, "SELECT score, status, explain_json FROM accounts WHERE id = ?", acc)[0];
    return { score: row.score, status: row.status, ex: JSON.parse(row.explain_json) };
  };
  const c = (metricId, cmp, value, value2) => ({ type: "cond", metricId, cmp, value: String(value), ...(value2 !== undefined ? { value2: String(value2) } : {}) });
  const g = (op, ...children) => ({ type: "group", op, children });
  const status = (s) => ({ yellow: "amber" }[s] ?? s);
  const expect = async (label, rules, vals, score, st) => {
    if (rules) await setRules(rules);
    const r = await setVals(vals);
    const sum = r.ex.base + r.ex.fired.reduce((s, f) => s + f.points, 0);
    t.check("Scoring", label, r.score === score && r.status === st, `score ${r.score} ${status(r.status)} (expected ${score} ${status(st)}); explanation: base ${r.ex.base} ${r.ex.fired.map((f) => `${f.name} ${f.points}`).join(", ") || "no rules fired"} = ${sum}`);
  };

  // ---- every numeric comparator, on and around its boundary
  const one = (cond) => [{ name: "probe", points: -10, cond: g("AND", cond) }];
  await expect("< fires below the value (49 < 50)", one(c(P, "<", 50)), { P: 49 }, 90, "green");
  await expect("< does not fire on the value (50 < 50)", null, { P: 50 }, 100, "green");
  await expect("<= fires on the value", one(c(P, "<=", 50)), { P: 50 }, 90, "green");
  await expect("> fires above (51 > 50)", one(c(P, ">", 50)), { P: 51 }, 90, "green");
  await expect("> does not fire on the value", null, { P: 50 }, 100, "green");
  await expect(">= fires on the value", one(c(P, ">=", 50)), { P: 50 }, 90, "green");
  await expect(">= does not fire just below (49.99)", null, { P: 49.99 }, 100, "green");
  await expect("== fires on equal", one(c(N, "==", 3)), { N: 3 }, 90, "green");
  await expect("== does not fire on 3.0001", null, { N: 3.0001 }, 100, "green");
  await expect("!= fires on different", one(c(N, "!=", 3)), { N: 4 }, 90, "green");
  await expect("!= does not fire when the value is missing", null, {}, 100, "green");
  await expect("between is inclusive at the low end", one(c(C, "between", 10000, 20000)), { C: 10000 }, 90, "green");
  await expect("between is inclusive at the high end", null, { C: 20000 }, 90, "green");
  await expect("between does not fire outside (9,999.99)", null, { C: 9999.99 }, 100, "green");
  await expect("between with reversed bounds (20000..10000) still works", one(c(C, "between", 20000, 10000)), { C: 15000 }, 90, "green");
  // ---- picklist & boolean
  await expect("picklist == is case-insensitive (rule 'gold', value 'Gold')", one(c(K, "==", "Gold")), { K: "gold" }, 90, "green");
  await expect("picklist != fires on a different option", one(c(K, "!=", "Gold")), { K: "Silver" }, 90, "green");
  await expect("picklist != does not fire when blank", null, {}, 100, "green");
  await expect("boolean == Yes fires on Yes", one(c(B, "==", "Yes")), { B: "Yes" }, 90, "green");
  await expect("boolean == No does not fire on Yes", one(c(B, "==", "No")), { B: "Yes" }, 100, "green");
  await expect("boolean == No fires on No", null, { B: "no" }, 90, "green");
  // ---- AND / OR nesting: (Adoption < 50 OR Tier == Bronze) AND Sponsor == No
  const nested = [{ name: "nested", points: -25, cond: g("AND", g("OR", c(P, "<", 50), c(K, "==", "Bronze")), c(B, "==", "No")) }];
  await expect("nested: (T OR F) AND T fires", nested, { P: 30, K: "Gold", B: "No" }, 75, "green");
  await expect("nested: (F OR T) AND T fires", null, { P: 80, K: "Bronze", B: "No" }, 75, "green");
  await expect("nested: (F OR F) AND T does not fire", null, { P: 80, K: "Gold", B: "No" }, 100, "green");
  await expect("nested: (T OR T) AND F does not fire", null, { P: 30, K: "Bronze", B: "Yes" }, 100, "green");
  await expect("nested: missing value inside OR counts as false", null, { K: "Bronze", B: "No" }, 75, "green");
  await expect("nested: missing value in the AND branch blocks the rule", null, { P: 30, K: "Bronze" }, 100, "green");
  // ---- points, clamping, bands, flags
  await expect("points add up (-20 and -15 = 65, Amber)", [{ points: -20, cond: g("AND", c(P, "<", 50)) }, { points: -15, cond: g("AND", c(N, ">", 5)) }], { P: 10, N: 9 }, 65, "yellow");
  await expect("score is clamped at 0 (100 - 150)", [{ points: -150, cond: g("AND", c(P, "<", 50)) }], { P: 10 }, 0, "red");
  await expect("score is clamped at 100 (100 + 50)", [{ points: 50, cond: g("AND", c(P, ">", 50)) }], { P: 90 }, 100, "green");
  await expect("band edge: exactly 70 is Green", [{ points: -30, cond: g("AND", c(P, "<", 50)) }], { P: 10 }, 70, "green");
  await expect("band edge: 69 is Amber", [{ points: -31, cond: g("AND", c(P, "<", 50)) }], { P: 10 }, 69, "yellow");
  await expect("band edge: exactly 40 is Amber", [{ points: -60, cond: g("AND", c(P, "<", 50)) }], { P: 10 }, 40, "yellow");
  await expect("band edge: 39 is Red", [{ points: -61, cond: g("AND", c(P, "<", 50)) }], { P: 10 }, 39, "red");
  await expect("Amber flag escalates a 100-point account to Amber", [{ points: 0, flag: "yellow", cond: g("AND", c(P, "<", 50)) }], { P: 10 }, 100, "yellow");
  await expect("Red flag escalates to Red", [{ points: 0, flag: "red", cond: g("AND", c(P, "<", 50)) }], { P: 10 }, 100, "red");
  await expect("a flag never improves status (Red band + Amber flag stays Red)", [{ points: -80, flag: "yellow", cond: g("AND", c(P, "<", 50)) }], { P: 10 }, 20, "red");
  await expect("worst flag wins (Amber + Red flags = Red)", [{ points: 0, flag: "yellow", cond: g("AND", c(P, "<", 50)) }, { points: 0, flag: "red", cond: g("AND", c(N, ">", 1)) }], { P: 10, N: 5 }, 100, "red");
  await expect("an inactive rule never fires", [{ points: -50, active: false, cond: g("AND", c(P, "<", 50)) }], { P: 10 }, 100, "green");
  await expect("no values at all: base score, nothing fires", [{ points: -50, cond: g("AND", c(P, "<", 50)) }], {}, 100, "green");
  await settings(120);
  await expect("base 120: the upper clamp follows the base (120 stays 120)", [{ points: 10, cond: g("AND", c(P, ">", 0)) }], { P: 10 }, 120, "green");
  await settings();
  let r = await A.action("saveRuleAction", [null, { name: "too big", points: 1001, flag: "none", active: true, condition: g("AND", c(P, "<", 1)) }]);
  t.check("Scoring", "rule points above ±1000 are refused", !!r.result?.error, JSON.stringify(r.result));
  r = await A.action("saveRuleAction", [null, { name: "fraction", points: 2.6, flag: "none", active: true, condition: g("AND", c(P, "<", 1)) }]);
  t.check("Scoring", "fractional points are rounded (2.6 -> 3)", q(dbPath, "SELECT points FROM rules WHERE tenant_id = ? AND name = 'fraction'", T)[0]?.points === 3);
  r = await A.action("saveRuleAction", [null, { name: "empty", points: -5, flag: "none", active: true, condition: g("AND") }]);
  t.check("Scoring", "a rule with an empty condition group is refused", !!r.result?.error, JSON.stringify(r.result));
  r = await A.action("saveRuleAction", [null, { name: "bad op", points: -5, flag: "none", active: true, condition: g("AND", c(K, "<", "Gold")) }]);
  t.check("Scoring", "a numeric operator on a picklist is refused", !!r.result?.error, JSON.stringify(r.result));
  r = await A.action("saveRuleAction", [null, { name: "bad option", points: -5, flag: "none", active: true, condition: g("AND", c(K, "==", "Platinum")) }]);
  t.check("Scoring", "a picklist value that is not an option is refused", !!r.result?.error, JSON.stringify(r.result));
  await settings(100, 40, 70).then((x) => t.check("Scoring", "Amber threshold above Green threshold is refused", !!x.result?.error, JSON.stringify(x.result)));

  // ---- value hygiene
  for (const [label, metric, v] of [["percentage above 100 (250%)", P, "250"], ["negative percentage (-5%)", P, "-5"], ["negative ARR (-$1,000)", C, "-1000"], ["percentage 1e308", P, "1e308"]]) {
    r = await A.action("updateMetricInlineAction", [acc, metric, null, fd({ value: v })]);
    t.finding("Values", `${label} is refused`, !!r.result?.error, JSON.stringify(r.result));
  }
  // ---- after a rule change every account is rescored
  // (out-of-range values such as 1e308 are now refused, so set a known value first)
  await A.action("updateMetricInlineAction", [acc, P, null, fd({ value: "60" })]);
  await setRules([{ points: -40, cond: g("AND", c(P, "<", 50)) }]);
  t.check("Scoring", "changing a rule rescores accounts immediately (no manual recalc)", q(dbPath, "SELECT score FROM accounts WHERE id = ?", acc)[0].score === 100, "value 60% -> rule (< 50) doesn't fire -> 100");
  await setRules([{ points: -40, cond: g("AND", c(P, "<", 70)) }]);
  t.check("Scoring", "...and the stricter rule (< 70) fires on the next change without a manual recalc", q(dbPath, "SELECT score FROM accounts WHERE id = ?", acc)[0].score === 60, "60% < 70 -> 100 - 40 = 60");

  // ---- IMPORT ACCURACY
  const imp = async (rows, blankClears = false, dateOrder) => (await A.action("importAccountsAction", [{ fileName: "accuracy.csv", blankClears, rows, dateOrder }])).result;
  const acct = (name) => q(dbPath, "SELECT * FROM accounts WHERE tenant_id = ? AND name = ? COLLATE NOCASE", T, name);
  const val = (name, m) => q(dbPath, "SELECT v.value_num n, v.value_text t FROM metric_values v JOIN accounts a ON a.id = v.account_id WHERE a.tenant_id = ? AND a.name = ? COLLATE NOCASE AND v.metric_id = ?", T, name, m)[0];
  r = await imp([{ name: "Maple Robotics", renewal: "2027-03-31", metrics: { [P]: { v: 55 }, [K]: { v: "Gold" } } }, { name: "Willow Bank", metrics: { [P]: { v: 20 } } }]);
  t.check("Import", "first import creates 2 accounts", r.created === 2, JSON.stringify(r));
  const willowBefore = JSON.stringify(q(dbPath, "SELECT a.*, (SELECT group_concat(value_num) FROM metric_values WHERE account_id = a.id) v FROM accounts a WHERE name = 'Willow Bank'"));
  r = await imp([{ name: "  maple robotics ", metrics: { [P]: { v: 65 } } }]);
  t.check("Import", "re-import matches the existing account case- and space-insensitively (no duplicate)", acct("Maple Robotics").length === 1 && r.updated === 1 && val("Maple Robotics", P).n === 65, JSON.stringify(r));
  t.check("Import", "re-import touched only the named account", JSON.stringify(q(dbPath, "SELECT a.*, (SELECT group_concat(value_num) FROM metric_values WHERE account_id = a.id) v FROM accounts a WHERE name = 'Willow Bank'")) === willowBefore);
  t.check("Import", "blank cells keep existing values when 'blank clears' is off", val("Maple Robotics", K)?.t === "Gold");
  r = await imp([{ name: "Maple Robotics", metrics: { [K]: { v: "" } } }], true);
  t.check("Import", "blank cells clear values when 'blank clears' is on", val("Maple Robotics", K) === undefined, JSON.stringify(r));
  r = await imp([{ name: "Cedar Labs", metrics: { [P]: { v: 10 } } }, { name: "Cedar Labs", metrics: { [P]: { v: 90 } } }]);
  t.finding("Import", "the same account twice in one file is flagged as a duplicate", (r.errors ?? []).some((e) => /duplicate/i.test(e)), `rows silently merged: result ${JSON.stringify({ created: r.created, updated: r.updated, errors: r.errors })}, final Adoption ${val("Cedar Labs", P)?.n}% (last row wins, no warning)`);
  // numbers
  for (const [label, input, formatted, want] of [["'1,200' -> 1200", "1,200", undefined, 1200], ["'$1,200.50' -> 1200.5", "$1,200.50", undefined, 1200.5], ["'45%' text -> 45", "45%", undefined, 45], ["Excel % cell 0.45 shown as 45% -> 45", 0.45, "45%", 45], ["' 7 ' -> 7", " 7 ", undefined, 7]]) {
    const m = label.includes("%") ? P : C;
    await imp([{ name: "Number Co", metrics: { [m]: { v: input, w: formatted } } }]);
    t.check("Import", `number format ${label}`, val("Number Co", m)?.n === want, `stored ${val("Number Co", m)?.n}`);
  }
  r = await imp([{ name: "Euro Co", metrics: { [C]: { v: "1.200,50" } } }]);
  t.finding("Import", "European number '1.200,50' (1,200.50) is refused or read correctly", val("Euro Co", C)?.n === 1200.5 || (r.errors ?? []).length > 0, `stored as ${val("Euro Co", C)?.n} with no warning`);
  r = await imp([{ name: "Paren Co", metrics: { [C]: { v: "(500)" } } }]);
  t.check("Import", "accounting negative '(500)' is refused (not silently stored)", val("Paren Co", C) === undefined && (r.errors ?? []).length > 0, JSON.stringify(r.errors));
  // dates
  const ren = (name) => acct(name)[0]?.renewal_date ?? null;
  for (const [label, input, want] of [["ISO 2027-03-31", "2027-03-31", "2027-03-31"], ["Excel date cell (2027-03-31T00:00:00 local)", new Date(2027, 2, 31).toString(), "2027-03-31"], ["'March 31, 2027'", "March 31, 2027", "2027-03-31"]]) {
    r = await imp([{ name: `Date ${label}`, renewal: input, metrics: {} }]);
    t.finding("Import", `date ${label} is stored as ${want}`, ren(`Date ${label}`) === want, `stored ${ren(`Date ${label}`)} ${(r.errors ?? []).join(" ")}`);
  }
  // day/month order: clear dates are read either way, ambiguous ones only with the order chosen in the preview
  r = await imp([{ name: "Date UK", renewal: "31/03/2027", metrics: {} }]);
  t.check("Import", "India/UK date '31/03/2027' (no month 31, so not ambiguous) is stored as 2027-03-31", ren("Date UK") === "2027-03-31", JSON.stringify(r.errors));
  r = await imp([{ name: "Date Ambiguous", renewal: "03/04/2027", metrics: {} }]);
  t.check("Import", "'03/04/2027' with no date order chosen is refused as ambiguous, not guessed", acct("Date Ambiguous").length === 0 && /ambiguous/.test((r.errors ?? []).join(" ")), JSON.stringify(r.errors));
  await imp([{ name: "Date Day First", renewal: "03/04/2027", metrics: {} }], false, "dmy");
  await imp([{ name: "Date Month First", renewal: "03/04/2027", metrics: {} }], false, "mdy");
  t.check("Import", "'03/04/2027' is 3 April with day-first chosen and 4 March with month-first", ren("Date Day First") === "2027-04-03" && ren("Date Month First") === "2027-03-04", `${ren("Date Day First")} / ${ren("Date Month First")}`);
  r = await imp([{ name: "Date Feb30", renewal: "2027-02-30", metrics: {} }]);
  t.finding("Import", "impossible date 2027-02-30 is refused", acct("Date Feb30").length === 0, `stored ${ren("Date Feb30")}`);
  // ---- the real importer in a real browser: an .xlsx with a genuine Excel date cell, users in India and in London
  try {
    const { createRequire } = await import("node:module");
    const { chromium } = createRequire(path.join(APP, "package.json"))("playwright");
    const { XLSX, WORK } = await import("./lib.mjs");
    const fs = await import("node:fs");
    const browser = await chromium.launch();
    for (const tz of ["Asia/Kolkata", "Europe/London", "America/New_York"]) {
      const name = `Excel Date ${tz}`;
      const ws = XLSX.utils.aoa_to_sheet([["Account Name", "Renewal Date"], [name, new Date(Date.UTC(2027, 2, 31))]], { cellDates: true });
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Accounts");
      fs.mkdirSync(WORK, { recursive: true });
      const file = path.join(WORK, `dates-${tz.replace("/", "-")}.xlsx`); XLSX.writeFile(wb, file);
      const ctx = await browser.newContext({ timezoneId: tz });
      await ctx.addCookies([{ name: "retentia_session", value: /retentia_session=([0-9a-f]+)/.exec(A.cookie)[1], url: base }]);
      const p = await ctx.newPage();
      await p.goto(base + "/w/admin/import");
      await p.setInputFiles('input[type="file"]', file);
      const shown = await p.locator("td.text-xs.text-slate-500").nth(1).innerText().catch(() => "?");
      await p.getByRole("button", { name: /Import 1 row/ }).click();
      await p.getByText(/Import complete/).waitFor({ timeout: 30000 });
      await ctx.close();
      t.finding("Import", `real .xlsx upload, browser in ${tz}: Excel date 31-Mar-2027 is stored as 2027-03-31`, ren(name) === "2027-03-31", `spreadsheet preview showed "${shown}", stored renewal date ${ren(name)}`);
    }
    { // CSV typed by hand: dates as text
      const ctx = await browser.newContext({ timezoneId: "Asia/Kolkata" });
      await ctx.addCookies([{ name: "retentia_session", value: /retentia_session=([0-9a-f]+)/.exec(A.cookie)[1], url: base }]);
      const p = await ctx.newPage();
      const file = path.join(WORK, "dates.csv");
      fs.writeFileSync(file, "Account Name,Renewal Date\nCSV ISO,2027-03-31\nCSV US,03/31/2027\nCSV Text,31-Mar-2027\nCSV Long,\"March 31, 2027\"\n");
      await p.goto(base + "/w/admin/import");
      await p.setInputFiles('input[type="file"]', file);
      await p.getByRole("button", { name: /Import 4 row/ }).click();
      await p.getByText(/Import complete/).waitFor({ timeout: 30000 });
      await ctx.close();
      const got = ["CSV ISO", "CSV US", "CSV Text", "CSV Long"].map((n) => `${n}=${ren(n)}`);
      t.finding("Import", "CSV upload (browser in India): 2027-03-31, 03/31/2027, 31-Mar-2027 and 'March 31, 2027' all store 2027-03-31", got.every((x) => x.endsWith("2027-03-31")), got.join(", "));
    }    await browser.close();
  } catch (e) { t.check("Import", "browser date import test ran", false, e.message.slice(0, 300)); }

  // ---- explanation always matches the score (every account in this test database)
  const sw = sweep(dbPath);
  t.check("Explain", `stored score & status match an independent re-calculation for all ${sw.accounts - sw.unscored} scored accounts`, sw.mismatch.length === 0, JSON.stringify(sw.mismatch.slice(0, 5)));
  t.check("Explain", "every explanation adds up: base + fired points (clamped) = shown score and status", sw.explainMismatch.length === 0, JSON.stringify(sw.explainMismatch.slice(0, 5)));
  // the live database (read-only copy semantics: opened read-only)
  const live = sweep(path.join(APP, "data", "retentia.db"));
  t.check("Explain", `LIVE data (read-only): every explanation adds up for ${live.accounts - live.unscored} scored accounts`, live.explainMismatch.length === 0, JSON.stringify(live.explainMismatch.slice(0, 3)));
  t.finding("Explain", "LIVE data (read-only): stored scores equal a fresh re-calculation (nothing stale)", live.mismatch.length === 0, `${live.mismatch.length} of ${live.accounts} stale: ${JSON.stringify(live.mismatch.slice(0, 3))}`);
  // Days to Renewal metric vs renewal date (live)
  const drift = (() => { const d = new Database(path.join(APP, "data", "retentia.db"), { readonly: true });
    const rows = d.prepare(`SELECT t.name tenant, a.name, a.renewal_date, v.value_num days, v.updated_at FROM accounts a JOIN tenants t ON t.id = a.tenant_id JOIN metrics m ON m.tenant_id = a.tenant_id AND m.name = 'Days to Renewal' JOIN metric_values v ON v.account_id = a.id AND v.metric_id = m.id WHERE a.renewal_date IS NOT NULL`).all(); d.close();
    return rows.map((r) => ({ ...r, actual: Math.round((Date.parse(r.renewal_date) - Date.now()) / 864e5) })).filter((r) => Math.abs(r.actual - r.days) > 2); })();
  t.finding("Values", "LIVE data: the 'Days to Renewal' metric agrees with the account's renewal date", drift.length === 0, `${drift.length} accounts disagree, e.g. ${drift.slice(0, 3).map((x) => `${x.name}: metric ${x.days} days, renewal date says ${x.actual}`).join("; ")} (the metric is a typed-in number that never counts down, and renewal rules use it)`);
  return t.save();
}
