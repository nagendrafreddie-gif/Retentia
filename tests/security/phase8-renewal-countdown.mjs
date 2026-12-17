// PHASE 8: Days to Renewal has one source per account.
// With a Renewal Date the value is the countdown and cannot be typed over (form, inline editor or import).
// Before this fix a typed value was accepted, written to the audit log, and replaced a moment later.
// Without a Renewal Date the number can still be typed.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { APP, Client, fd, q, Suite } from "./lib.mjs";

export async function phase8(base, dbPath, S) {
  const t = new Suite("phase8-renewal-countdown");
  const A = "Days to Renewal";
  const { todayIn, addDays } = await import(pathToFileURL(path.join(APP, "lib", "dates.ts")).href);
  const today = todayIn();
  const admin = await Client.login(base, S.victim.emails.admin);
  const tid = S.victim.tenantId;
  const days = q(dbPath, "SELECT id FROM metrics WHERE tenant_id = ? AND name = 'Days to Renewal'", tid)[0]?.id;
  t.check(A, "the company has a Days to Renewal metric", !!days);
  const accId = (n) => q(dbPath, "SELECT id FROM accounts WHERE tenant_id = ? AND name = ?", tid, n)[0]?.id;
  const val = (id) => q(dbPath, "SELECT value_num n, source FROM metric_values WHERE account_id = ? AND metric_id = ?", id, days)[0];
  const auditFor = (id) => q(dbPath, "SELECT details FROM audit_log WHERE account_id = ? ORDER BY id", id).map((r) => r.details).join(" | ");

  // 1. account form: a typed number next to a Renewal Date is ignored, and not logged as a change
  await admin.action("saveAccountAction", [null, null, fd({ name: "P8 Dated Co", renewal_date: addDays(today, 30) })]);
  const dated = accId("P8 Dated Co");
  t.check(A, "a new account with a Renewal Date gets the countdown (30)", val(dated)?.n === 30 && val(dated)?.source === "renewal_date", JSON.stringify(val(dated)));
  let r = await admin.action("saveAccountAction", [dated, null, fd({ name: "P8 Dated Co", renewal_date: addDays(today, 30), [`metric_${days}`]: "5" })]);
  t.check(A, "the account form cannot type over the countdown", val(dated)?.n === 30, `${JSON.stringify(val(dated))} ${JSON.stringify(r.result)}`);
  t.check(A, "no misleading 'Days to Renewal: 30 → 5' entry in the audit log", !/Days to Renewal: 30 → 5/.test(auditFor(dated)), auditFor(dated));

  // 2. inline editor on Account Detail: refused with a clear message
  r = await admin.action("updateMetricInlineAction", [dated, days, null, fd({ value: "5", note: "" })]);
  t.check(A, "the inline editor refuses a typed value and says why", /counted from the account's Renewal Date/.test(r.result?.error ?? "") && val(dated)?.n === 30, JSON.stringify(r.result));

  // 3. moving the Renewal Date still moves the countdown
  await admin.action("saveAccountAction", [dated, null, fd({ name: "P8 Dated Co", renewal_date: addDays(today, 75) })]);
  t.check(A, "changing the Renewal Date changes Days to Renewal at once (75)", val(dated)?.n === 75, JSON.stringify(val(dated)));

  // 4. no Renewal Date: the number can be typed, in the form and inline
  await admin.action("saveAccountAction", [null, null, fd({ name: "P8 Undated Co", [`metric_${days}`]: "40" })]);
  const undated = accId("P8 Undated Co");
  t.check(A, "without a Renewal Date the form takes a typed number (40)", val(undated)?.n === 40 && val(undated)?.source === "manual", JSON.stringify(val(undated)));
  r = await admin.action("updateMetricInlineAction", [undated, days, null, fd({ value: "45", note: "" })]);
  t.check(A, "without a Renewal Date the inline editor takes a typed number (45)", val(undated)?.n === 45 && !r.result?.error, `${JSON.stringify(val(undated))} ${JSON.stringify(r.result)}`);

  // 5. clearing the Renewal Date hands the number back to typing
  await admin.action("saveAccountAction", [dated, null, fd({ name: "P8 Dated Co", renewal_date: "" })]);
  r = await admin.action("updateMetricInlineAction", [dated, days, null, fd({ value: "12", note: "" })]);
  t.check(A, "after the Renewal Date is cleared, the number can be typed again (12)", val(dated)?.n === 12 && !r.result?.error, `${JSON.stringify(val(dated))} ${JSON.stringify(r.result)}`);

  // 6. import: the Renewal Date wins over a Days to Renewal column; rows without one keep the typed number
  r = await admin.action("importAccountsAction", [{ fileName: "p8.csv", blankClears: false, rows: [
    { name: "P8 Import Dated", line: 2, renewal: addDays(today, 60), metrics: { [days]: { v: 5 } } },
    { name: "P8 Import Undated", line: 3, metrics: { [days]: { v: 7 } } },
  ] }]);
  const iD = accId("P8 Import Dated"), iU = accId("P8 Import Undated");
  t.check(A, "import: a row with a Renewal Date gets the countdown, not the file's number (60, not 5)", val(iD)?.n === 60, `${JSON.stringify(val(iD))} ${JSON.stringify(r.result)?.slice(0, 200)}`);
  t.check(A, "import: a row without a Renewal Date keeps the file's number (7)", val(iU)?.n === 7, JSON.stringify(val(iU)));
  t.check(A, "import: no 'Days to Renewal → 5' change is logged for the dated row", !/Days to Renewal: [^|]*→ 5\b/.test(auditFor(iD)), auditFor(iD));

  // 7. the page says where the number comes from, and offers no edit button for it
  const page = await admin.get(`/w/accounts/${iD}`);
  const html = page.text.replace(/<!-- -->/g, "");
  t.check(A, "Account Detail shows the value as automatic, from the Renewal Date", /auto · in 60 days/.test(html) && /auto, from Renewal Date/.test(html), page.status);
  t.check(A, "Account Detail header reads 'Renewal: … (in 60 days)'", /\(in 60 days\)/.test(html));

  return t.save();
}
