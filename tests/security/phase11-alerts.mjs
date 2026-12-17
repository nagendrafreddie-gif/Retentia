// PHASE 11 (feature C, 2026-12-17): alert workflow.
// Rules with "Raise an alert" open an alert when they fire (one open/acknowledged per account and rule) and
// close it automatically when they stop firing. People acknowledge, resolve (reason + notes), suppress (reason +
// notes, optional end date) and reopen. Anyone who can see the account may act; nobody else can.
// Alerts page (filters), sidebar badge, account page, Dashboard tile, Digest section + Excel sheet.
import { Client, Database, fd, PW, q, Suite, xlsxRows } from "./lib.mjs";
import { html, newCompany } from "./feature-helpers.mjs";

export async function phase11(base, dbPath, S) {
  const t = new Suite("phase11-alerts");
  const A = "Alerts";
  const C = await newCompany(base, dbPath, "Alert Testing Co", "alerts.demo");
  const T = C.tenantId;
  const raise = Object.fromEntries(q(dbPath, "SELECT name, raise_alert FROM rules WHERE tenant_id = ? AND flag != 'none' OR (tenant_id = ? AND flag = 'none')", T, T).map((r) => [r.name, r.raise_alert]));
  t.check(A, "starter rules that flag Amber/Red raise alerts; the others do not", raise["Low adoption"] === 1 && raise["Multiple open escalations"] === 1 && raise["Negative sentiment"] === 0 && raise["NPS detractor territory"] === 0, JSON.stringify(raise));

  // two CSMs, each owning one account
  for (const k of ["csma", "csmb"]) {
    const r = await C.admin.action("createUserAction", [null, fd({ name: k.toUpperCase(), email: `${k}@alerts.demo`, password: PW })]);
    if (!r.result?.ok) throw new Error("createUser " + JSON.stringify(r.result));
  }
  const uid = (e) => q(dbPath, "SELECT id FROM users WHERE email = ?", e)[0].id;
  const csmA = await Client.login(base, "csma@alerts.demo"), csmB = await Client.login(base, "csmb@alerts.demo");
  const healthy = { adoption: 80, nps: 30, esc: 0, sentiment: "Positive", sponsor: "Yes" };
  const ownA = { owner_id: String(uid("csma@alerts.demo")) };
  let acc = await C.saveAccount("P11 Alpha", { ...healthy, adoption: 30 }, null, ownA);
  const beta = await C.saveAccount("P11 Beta", { ...healthy, esc: 3 }, null, { owner_id: String(uid("csmb@alerts.demo")) });
  const low = C.rule("Low adoption"), neg = C.rule("Negative sentiment");
  const alertsOf = (id, extra = "") => q(dbPath, `SELECT * FROM alerts WHERE account_id = ? ${extra} ORDER BY id`, id);
  const active = (id, ruleId) => q(dbPath, "SELECT * FROM alerts WHERE account_id = ? AND rule_id = ? AND status IN ('open','acknowledged')", id, ruleId)[0];

  // 1. opening
  let al = alertsOf(acc.id);
  t.check(A, "a firing rule with alerts on opens one alert (Low adoption, Amber)", al.length === 1 && al[0].status === "open" && al[0].severity === "yellow" && al[0].kind === "rule" && al[0].rule_id === low.id, JSON.stringify(al));
  t.check(A, "the alert copies the trigger, recommendation and category", al[0].trigger_summary === "Adoption < 40%" && al[0].recommendation === low.recommendation && al[0].category === "adoption", JSON.stringify(al[0]));
  const sys = q(dbPath, "SELECT * FROM audit_log WHERE account_id = ? AND action = 'alert.open'", acc.id);
  t.check(A, "opening is in the company audit log, by 'system'", sys.length === 1 && sys[0].actor_email === "system" && sys[0].tenant_id === T, JSON.stringify(sys));
  await C.saveAccount("P11 Alpha", { ...healthy, adoption: 31 }, acc.id, ownA);
  t.check(A, "rescoring while the rule still fires does not open a second alert", alertsOf(acc.id).length === 1);
  t.check(A, "a rule without 'raise alert' opens nothing (Negative sentiment)", (await C.saveAccount("P11 Alpha", { ...healthy, adoption: 31, sentiment: "Detractor" }, acc.id, ownA), !alertsOf(acc.id).some((a) => a.rule_id === neg.id)));
  let r = await C.admin.action("saveRuleAction", [neg.id, C.rulePayload(neg, { raise_alert: true })]);
  const info = active(acc.id, neg.id);
  t.check(A, "turning 'Raise an alert' on for a rule opens its alerts at once (Info when the rule has no flag)", r.result?.ok && info?.severity === "info", JSON.stringify(info ?? r.result));

  // 2. acknowledge / resolve
  const lowAlert = active(acc.id, low.id);
  r = await csmA.action("acknowledgeAlertAction", [lowAlert.id, null]);
  let row = q(dbPath, "SELECT * FROM alerts WHERE id = ?", lowAlert.id)[0];
  t.check(A, "the account owner can acknowledge", r.result?.ok && row.status === "acknowledged" && row.acknowledged_by === uid("csma@alerts.demo"), JSON.stringify(r.result));
  r = await csmA.action("acknowledgeAlertAction", [lowAlert.id, null]);
  t.check(A, "acknowledging twice is refused", /only an open alert/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await csmA.action("resolveAlertAction", [lowAlert.id, null, fd({ resolution_type: "", notes: "done" })]);
  t.check(A, "resolving needs a resolution type", /Choose how/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await csmA.action("resolveAlertAction", [lowAlert.id, null, fd({ resolution_type: "Recovered", notes: "  " })]);
  t.check(A, "resolving needs notes", /note/i.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await csmA.action("resolveAlertAction", [lowAlert.id, null, fd({ resolution_type: "Made up", notes: "x" })]);
  t.check(A, "only the listed resolution types are accepted", /Choose how/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await csmA.action("resolveAlertAction", [lowAlert.id, null, fd({ resolution_type: "Recovered", notes: "x".repeat(2001) })]);
  t.check(A, "notes over 2,000 characters are refused", /too long/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await csmA.action("resolveAlertAction", [lowAlert.id, null, fd({ resolution_type: "Recovered", notes: "Workshop held, usage plan agreed" })]);
  row = q(dbPath, "SELECT * FROM alerts WHERE id = ?", lowAlert.id)[0];
  t.check(A, "resolve with type + notes closes the alert and records who", r.result?.ok && row.status === "resolved" && row.resolution_type === "Recovered" && row.resolved_by === uid("csma@alerts.demo") && row.auto_closed === 0, JSON.stringify(row));
  const logRes = q(dbPath, "SELECT * FROM audit_log WHERE account_id = ? AND action = 'alert.resolve'", acc.id)[0];
  t.check(A, "the resolution is in the audit log with the person's e-mail", logRes?.actor_email === "csma@alerts.demo" && /Workshop held/.test(logRes.details), JSON.stringify(logRes));
  await C.saveAccount("P11 Alpha", { ...healthy, adoption: 32, sentiment: "Detractor" }, acc.id, ownA);
  const again = active(acc.id, low.id);
  t.check(A, "if the rule still fires after a manual resolve, the next scoring opens a new alert", again && again.id !== lowAlert.id, JSON.stringify(again));

  // 3. suppress
  r = await csmA.action("suppressAlertAction", [again.id, null, fd({ reason: "", notes: "x" })]);
  t.check(A, "suppressing needs a reason", /reason/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await csmA.action("suppressAlertAction", [again.id, null, fd({ reason: "Known issue", notes: "" })]);
  t.check(A, "suppressing needs notes", /note/i.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await csmA.action("suppressAlertAction", [again.id, null, fd({ reason: "Known issue", notes: "x", until: "2020-01-01" })]);
  t.check(A, "a suppression end date in the past is refused", /from today/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await csmA.action("suppressAlertAction", [again.id, null, fd({ reason: "Known issue", notes: "Licence true-up pending", until: "" })]);
  t.check(A, "suppress without an end date = until the rule stops firing", r.result?.ok && q(dbPath, "SELECT status, suppressed_until FROM alerts WHERE id = ?", again.id)[0].status === "suppressed", JSON.stringify(r.result));
  await C.saveAccount("P11 Alpha", { ...healthy, adoption: 33, sentiment: "Detractor" }, acc.id, ownA);
  t.check(A, "while suppressed, rescoring opens no new alert for that rule", !active(acc.id, low.id) && alertsOf(acc.id, "AND rule_id = " + low.id).length === 2);

  // suppression with an end date that has passed: the same alert reopens
  const negAlert = active(acc.id, neg.id);
  const todayIst = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  r = await csmA.action("suppressAlertAction", [negAlert.id, null, fd({ reason: "Planned change", notes: "Exec change", until: todayIst })]);
  t.check(A, "suppress with an end date (today) is accepted", r.result?.ok && q(dbPath, "SELECT suppressed_until u FROM alerts WHERE id = ?", negAlert.id)[0].u === todayIst, JSON.stringify(r.result));
  await C.saveAccount("P11 Alpha", { ...healthy, adoption: 34, sentiment: "Detractor" }, acc.id, ownA);
  t.check(A, "through its end date the suppression holds", q(dbPath, "SELECT status FROM alerts WHERE id = ?", negAlert.id)[0].status === "suppressed");
  { const d = new Database(dbPath); d.prepare("UPDATE alerts SET suppressed_until = '2026-01-01' WHERE id = ?").run(negAlert.id); d.close(); } // as if the date has passed
  await C.saveAccount("P11 Alpha", { ...healthy, adoption: 35, sentiment: "Detractor" }, acc.id, ownA);
  row = q(dbPath, "SELECT * FROM alerts WHERE id = ?", negAlert.id)[0];
  t.check(A, "after the end date, the same alert reopens if the rule still fires", row.status === "open" && alertsOf(acc.id, "AND rule_id = " + neg.id).length === 1, JSON.stringify(row));
  t.check(A, "the reopening is logged by 'system'", q(dbPath, "SELECT 1 FROM audit_log WHERE account_id = ? AND action = 'alert.reopen' AND actor_email = 'system'", acc.id).length === 1);

  // 4. automatic close when the rule stops firing (also closes a suppressed alert)
  await C.saveAccount("P11 Alpha", { ...healthy }, acc.id, ownA);
  const closed = alertsOf(acc.id).filter((a) => a.auto_closed);
  t.check(A, "when the rules stop firing, open and suppressed alerts close automatically", alertsOf(acc.id, "AND status != 'resolved'").length === 0 && closed.length === 2 && closed.every((a) => a.resolution_type === "Cleared automatically"), JSON.stringify(alertsOf(acc.id).map((a) => [a.id, a.status, a.resolution_type])));
  t.check(A, "the automatic close is logged by 'system'", q(dbPath, "SELECT COUNT(*) n FROM audit_log WHERE account_id = ? AND action = 'alert.auto_resolve' AND actor_email = 'system'", acc.id)[0].n === 2);

  // 5. reopen
  r = await csmA.action("reopenAlertAction", [lowAlert.id, null]);
  t.check(A, "a resolved alert can be reopened", r.result?.ok && q(dbPath, "SELECT status FROM alerts WHERE id = ?", lowAlert.id)[0].status === "open", JSON.stringify(r.result));
  r = await csmA.action("reopenAlertAction", [again.id, null]);
  t.check(A, "reopening a second alert for the same account and rule is refused", /already open/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  let dupErr = "";
  { const d = new Database(dbPath); try { d.prepare("INSERT INTO alerts (tenant_id, account_id, rule_id, rule_name, severity, status) VALUES (?, ?, ?, 'dup', 'red', 'open')").run(T, acc.id, low.id); } catch (e) { dupErr = e.message; } d.close(); }
  t.check(A, "the database itself refuses two open alerts for one account and rule", /UNIQUE/.test(dupErr), dupErr);

  // 6. who may act
  const betaAlert = active(beta.id, C.rule("Multiple open escalations").id);
  t.check(A, "Beta (3 open escalations) has an Amber alert", betaAlert?.severity === "yellow", JSON.stringify(betaAlert));
  r = await csmA.action("acknowledgeAlertAction", [betaAlert.id, null]);
  t.check(A, "a CSM cannot act on an alert of an account outside their view", r.result?.error === "Alert not found." && q(dbPath, "SELECT status FROM alerts WHERE id = ?", betaAlert.id)[0].status === "open", JSON.stringify(r.result));
  const other = await Client.login(base, S.attacker.emails.admin);
  for (const [name, args] of [["acknowledgeAlertAction", [betaAlert.id, null]], ["resolveAlertAction", [betaAlert.id, null, fd({ resolution_type: "Recovered", notes: "x" })]], ["suppressAlertAction", [betaAlert.id, null, fd({ reason: "Other", notes: "x" })]], ["reopenAlertAction", [lowAlert.id, null]]]) {
    r = await other.action(name, args);
    t.check(A, `another company's admin cannot ${name.replace("AlertAction", "")} it`, r.result?.error === "Alert not found.", JSON.stringify(r.result));
  }
  r = await csmB.action("acknowledgeAlertAction", [betaAlert.id, null]);
  t.check(A, "Beta's owner can", r.result?.ok, JSON.stringify(r.result));

  // 7. pages
  let page = html(await C.admin.get("/w/alerts"));
  t.check(A, "the Alerts page lists open + acknowledged alerts by default", page.includes("P11 Alpha") && page.includes("P11 Beta") && page.includes("Workshop") === false);
  page = html(await csmA.get("/w/alerts"));
  t.check(A, "a CSM's Alerts page shows only accounts they can see", page.includes("P11 Alpha") && !page.includes("P11 Beta"));
  page = html(await C.admin.get("/w/alerts?status=resolved"));
  t.check(A, "status filter: Resolved shows closed alerts with their reason", page.includes("Cleared automatically"));
  page = html(await C.admin.get("/w/alerts?severity=info"));
  t.check(A, "severity filter: Amber alerts are not in an Info view", !page.includes("P11 Beta"));
  page = html(await C.admin.get("/w/alerts?category=operational"));
  t.check(A, "category filter: Operational shows Beta's escalations alert only", page.includes("P11 Beta") && !page.includes("P11 Alpha"));
  page = html(await C.admin.get("/w/alerts?kind=score_drop"));
  t.check(A, "type filter: no score-drop alerts here", !page.includes("P11 Beta") && !page.includes("P11 Alpha"));
  page = html(await C.admin.get(`/w/alerts?owner=${uid("csmb@alerts.demo")}`));
  t.check(A, "owner filter works", page.includes("P11 Beta") && !page.includes("P11 Alpha"));
  const badge = /data-alert-badge="(\d+)"/.exec(page)?.[1];
  t.check(A, "the sidebar shows the number of open alerts", Number(badge) === 2, badge);
  page = html(await C.admin.get(`/w/accounts/${acc.id}`));
  t.check(A, "the account page has an Alerts section with the open alert and its history", page.includes('id="alerts"') && page.includes("History: ") && page.includes("Reopen"));
  page = html(await C.admin.get("/w/dashboard"));
  t.check(A, "the Dashboard shows an Open alerts tile", /aria-label="Open alerts"[\s\S]{0,400}>2<\/div>/.test(page), page.match(/aria-label="Open alerts"[\s\S]{0,300}/)?.[0]);
  page = html(await C.admin.get("/w/digest"));
  t.check(A, "the Digest has an Open alerts section", page.includes("2 · Open alerts") && page.includes(low.recommendation));
  const x = xlsxRows((await C.admin.get("/api/digest/export?format=xlsx")).body, "Open Alerts");
  t.check(A, "the Digest Excel export has an 'Open Alerts' sheet", x.length === 2 && x.some((w) => w.Account === "P11 Beta" && w.Severity === "Amber" && w.Status === "Acknowledged"), JSON.stringify(x));

  // 8. rule deleted -> its alerts close; account deleted -> its alerts go
  await C.admin.action("deleteRuleAction", [C.rule("Multiple open escalations").id]);
  row = q(dbPath, "SELECT * FROM alerts WHERE id = ?", betaAlert.id)[0];
  t.check(A, "deleting a rule closes its alerts automatically", row.status === "resolved" && row.auto_closed === 1 && /deleted or deactivated/.test(row.resolution_notes) && row.rule_id === null, JSON.stringify(row));
  await C.admin.action("deleteAccountAction", [beta.id]);
  t.check(A, "deleting an account deletes its alerts", alertsOf(beta.id).length === 0);
  t.check(A, "no alert of this company points at another company's account", q(dbPath, "SELECT COUNT(*) n FROM alerts al JOIN accounts a ON a.id = al.account_id WHERE al.tenant_id != a.tenant_id")[0].n === 0);
  return t.save();
}
