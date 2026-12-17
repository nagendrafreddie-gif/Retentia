// PHASE 12 (feature D, 2026-12-17): score-drop (trend) alerts.
// A score-drop rule: "alert when health drops by at least X points within N days". It gives no points and has no
// metric condition (never evaluated as one). After the new score is worked out, the highest score the account held
// in the last N days is compared with it; a drop >= X opens a 'score_drop' alert, and the rule's flag can worsen the
// status while the drop lasts. The alert closes by itself when the drop no longer applies.
import { Database, q, Suite } from "./lib.mjs";
import { html, newCompany } from "./feature-helpers.mjs";
import { sweep } from "./phase4-accuracy.mjs";

export async function phase12(base, dbPath) {
  const t = new Suite("phase12-score-drop");
  const A = "Score drop";
  const C = await newCompany(base, dbPath, "Drop Testing Co", "drop.demo");
  const T = C.tenantId;
  const starter = q(dbPath, "SELECT * FROM rules WHERE tenant_id = ? AND kind = 'score_drop'", T);
  t.check(A, "a new company gets one starter score-drop rule: 20 points in 7 days, Red, alert on, no points", starter.length === 1 && starter[0].drop_points === 20 && starter[0].lookback_days === 7 && starter[0].flag === "red" && starter[0].raise_alert === 1 && starter[0].points === 0 && /recovery call within 48 hours/.test(starter[0].recommendation), JSON.stringify(starter));
  const drop = starter[0];

  // validation
  const payload = (x, n, extra = {}) => ({ kind: "score_drop", name: "P12 drop", points: 0, flag: "yellow", active: true, condition: { type: "group", op: "AND", children: [] }, recommendation: "", drop_points: x, lookback_days: n, ...extra });
  for (const [x, n, why] of [[0, 7, "drop 0"], [101, 7, "drop 101"], [2.5, 7, "drop 2.5"], [10, 0, "0 days"], [10, 366, "366 days"]]) {
    const r = await C.admin.action("saveRuleAction", [null, payload(x, n)]);
    t.check(A, `refused: ${why}`, /whole number/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  }
  let r = await C.admin.action("saveRuleAction", [null, { ...payload(10, 7), kind: "bogus" }]);
  t.check(A, "an unknown rule type is refused", r.result?.error === "Invalid rule type.", JSON.stringify(r.result));

  // a drop of exactly 20 within 7 days
  const healthy = { adoption: 80, nps: 30, esc: 0, sentiment: "Positive", sponsor: "Yes" };
  let a = await C.saveAccount("P12 Alpha", healthy);
  t.check(A, "starts healthy at 100, no trend alert", a.score === 100 && !JSON.parse(a.explain_json).trend, a.explain_json);
  a = await C.saveAccount("P12 Alpha", { ...healthy, adoption: 30 }, a.id);
  let ex = JSON.parse(a.explain_json);
  t.check(A, "the score-drop rule adds no points (100 - 20 for Low adoption = 80)", a.score === 80 && ex.rawScore === 80, `${a.score} ${ex.rawScore}`);
  t.check(A, "the score-drop rule is never evaluated as a metric condition", !ex.fired.some((f) => f.ruleId === drop.id));
  t.check(A, "a 20-point drop in 7 days is recorded as a trend alert in the explanation", ex.trend?.length === 1 && ex.trend[0].drop === 20 && ex.trend[0].from === 100 && ex.trend[0].to === 80, JSON.stringify(ex.trend));
  t.check(A, "its Red flag sets the status (80 would be Green; Low adoption alone makes it Amber)", a.status === "red" && ex.status === "red", a.status);
  let al = q(dbPath, "SELECT * FROM alerts WHERE account_id = ? AND kind = 'score_drop'", a.id);
  t.check(A, "a 'score_drop' alert opens, Red, with the summary and recommendation", al.length === 1 && al[0].status === "open" && al[0].severity === "red" && al[0].trigger_summary === "Health dropped 20 points in 7 days (100 → 80)" && al[0].recommendation === drop.recommendation && al[0].category === null, JSON.stringify(al));
  let page = html(await C.admin.get(`/w/accounts/${a.id}`));
  t.check(A, "the account page shows a separate 'Trend alert' line", page.includes("Trend alert: Sharp health drop") && page.includes("Health dropped 20 points in 7 days (100 → 80)"));
  page = html(await C.admin.get("/w/alerts?kind=score_drop"));
  t.check(A, "the Alerts page 'Score drops' filter lists it", page.includes("P12 Alpha") && page.includes("Score drop"));
  page = html(await C.admin.get("/w/admin/rules"));
  t.check(A, "the Rules page shows the rule in words", page.includes("IF health drops by ≥ 20 points within 7 days → alert & Flag Red (no points)"));

  // rescoring while still dropped: one alert only
  await C.saveAccount("P12 Alpha", { ...healthy, adoption: 31 }, a.id);
  t.check(A, "rescoring while the drop lasts does not open a second alert", q(dbPath, "SELECT COUNT(*) n FROM alerts WHERE account_id = ? AND kind = 'score_drop'", a.id)[0].n === 1);

  // recovery closes it
  a = await C.saveAccount("P12 Alpha", healthy, a.id);
  al = q(dbPath, "SELECT * FROM alerts WHERE account_id = ? AND kind = 'score_drop'", a.id)[0];
  t.check(A, "when the score recovers, the alert closes automatically and the status is Green again", al.status === "resolved" && al.auto_closed === 1 && a.status === "green" && !JSON.parse(a.explain_json).trend, JSON.stringify(al));

  // a smaller drop does not fire
  const b = await C.saveAccount("P12 Beta", { ...healthy, nps: -5 });
  t.check(A, "a 10-point drop does not meet a 20-point rule", !JSON.parse(b.explain_json).trend && q(dbPath, "SELECT COUNT(*) n FROM alerts WHERE account_id = ? AND kind = 'score_drop'", b.id)[0].n === 0);

  // the window: only the last N days count
  let g = await C.saveAccount("P12 Gamma", { ...healthy, adoption: 30 }); // 80
  {
    const d = new Database(dbPath);
    d.prepare("DELETE FROM alerts WHERE account_id = ?").run(g.id);
    d.prepare("UPDATE score_history SET recorded_at = datetime('now', '-8 days') WHERE account_id = ?").run(g.id); // 80 eight days ago
    d.prepare("INSERT INTO score_history (tenant_id, account_id, score, status, recorded_at) VALUES (?, ?, 100, 'green', datetime('now', '-10 days'))").run(T, g.id);
    d.close();
  }
  g = await C.saveAccount("P12 Gamma", { ...healthy, adoption: 30, nps: -5 }, g.id); // 70
  t.check(A, "a higher score from before the window (100, 10 days ago) does not count; 80 -> 70 is only 10", g.score === 70 && !JSON.parse(g.explain_json).trend, g.explain_json);
  { const d = new Database(dbPath); d.prepare("INSERT INTO score_history (tenant_id, account_id, score, status, recorded_at) VALUES (?, ?, 100, 'green', datetime('now', '-3 days'))").run(T, g.id); d.close(); }
  g = await C.saveAccount("P12 Gamma", { ...healthy, adoption: 30, nps: -6 }, g.id);
  ex = JSON.parse(g.explain_json);
  t.check(A, "a high score inside the window counts (100, 3 days ago -> 70 = 30 points)", ex.trend?.[0]?.drop === 30 && ex.trend[0].from === 100, JSON.stringify(ex.trend));

  // edit, audit, deactivate
  r = await C.admin.action("saveRuleAction", [drop.id, payload(40, 14, { name: drop.name, flag: "red", recommendation: drop.recommendation })]);
  const edited = q(dbPath, "SELECT * FROM rules WHERE id = ?", drop.id)[0];
  t.check(A, "an admin can change X and N (40 points in 14 days)", r.result?.ok && edited.drop_points === 40 && edited.lookback_days === 14 && edited.points === 0 && edited.raise_alert === 1, JSON.stringify(edited));
  t.check(A, "the change is in the audit log", /"drop_points":40/.test(q(dbPath, "SELECT details FROM audit_log WHERE tenant_id = ? AND action = 'rule.save' ORDER BY id DESC LIMIT 1", T)[0].details));
  g = q(dbPath, "SELECT * FROM accounts WHERE id = ?", g.id)[0];
  const ga = q(dbPath, "SELECT * FROM alerts WHERE account_id = ? AND kind = 'score_drop'", g.id)[0];
  t.check(A, "with 40 points needed, the 30-point drop no longer applies: alert closed, status back to Amber", ga?.status === "resolved" && ga.auto_closed === 1 && g.status === "yellow", `${JSON.stringify(ga)} ${g.status}`);
  r = await C.admin.action("saveRuleAction", [drop.id, payload(10, 14, { name: drop.name, flag: "red" })]);
  t.check(A, "at 10 points it applies again and a new alert opens", q(dbPath, "SELECT COUNT(*) n FROM alerts WHERE account_id = ? AND kind = 'score_drop' AND status = 'open'", g.id)[0].n === 1);
  await C.admin.action("toggleRuleAction", [drop.id]);
  const off = q(dbPath, "SELECT * FROM alerts WHERE account_id = ? AND kind = 'score_drop' ORDER BY id DESC", g.id)[0];
  t.check(A, "deactivating the rule closes its alerts and removes the trend flag", off.status === "resolved" && /deactivated/.test(off.resolution_notes) && q(dbPath, "SELECT status FROM accounts WHERE id = ?", g.id)[0].status === "yellow", JSON.stringify(off));

  // independent re-check of every stored score in the test database
  const sw = sweep(dbPath);
  t.check(A, "every stored score and explanation still agrees with an independent re-calculation", sw.mismatch.length === 0 && sw.explainMismatch.length === 0, JSON.stringify([sw.mismatch.slice(0, 3), sw.explainMismatch.slice(0, 3)]));
  return t.save();
}
