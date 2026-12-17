// PHASE 9 (feature A, 2026-12-17): a recommended action per rule.
// Shown under each fired rule in "Health score explained", in the Digest risk rows and in the Digest exports.
// New companies get sensible starter recommendations; the text has a length limit and the spreadsheet-formula guard.
import { q, Suite, xlsxRows } from "./lib.mjs";
import { html, newCompany } from "./feature-helpers.mjs";

export async function phase9(base, dbPath) {
  const t = new Suite("phase9-recommendations");
  const A = "Recommended action";
  const C = await newCompany(base, dbPath, "Recs Testing Co", "recs.demo");
  const starters = q(dbPath, "SELECT name, recommendation FROM rules WHERE tenant_id = ? AND kind = 'metric'", C.tenantId);
  t.check(A, "a new company's 6 starter rules each come with a recommended action", starters.length === 6 && starters.every((r) => r.recommendation.length > 20), JSON.stringify(starters.map((r) => r.recommendation.slice(0, 30))));

  // Low adoption (-20, Amber) fires for adoption 30
  const a = await C.saveAccount("P9 Low Adoption Co", { adoption: 30, nps: 20, esc: 0, sentiment: "Positive", sponsor: "Yes" });
  const low = C.rule("Low adoption");
  const fired = JSON.parse(a.explain_json).fired.find((f) => f.ruleId === low.id);
  t.check(A, "the stored explanation carries the fired rule's recommendation", fired?.recommendation === low.recommendation, JSON.stringify(fired));
  let page = html(await C.admin.get(`/w/accounts/${a.id}`));
  t.check(A, "Health score explained shows 'Recommended action:' under the fired rule", page.includes("Recommended action:") && page.includes(low.recommendation));

  // edit the recommendation
  const text = "P9: run an adoption workshop with the customer's admins";
  let r = await C.admin.action("saveRuleAction", [low.id, C.rulePayload(low, { recommendation: text })]);
  t.check(A, "a Company Admin can change a rule's recommended action", r.result?.ok && C.rule("Low adoption").recommendation === text, JSON.stringify(r.result));
  const log = q(dbPath, "SELECT details FROM audit_log WHERE tenant_id = ? AND action = 'rule.save' ORDER BY id DESC LIMIT 1", C.tenantId)[0]?.details ?? "";
  t.check(A, "the change is in the company audit log", log.includes(text), log);
  page = html(await C.admin.get(`/w/accounts/${a.id}`));
  t.check(A, "the account page shows the new text", page.includes(text));

  // limits
  r = await C.admin.action("saveRuleAction", [low.id, C.rulePayload(C.rule("Low adoption"), { recommendation: "x".repeat(501) })]);
  t.check(A, "a recommendation over 500 characters is refused", /too long/.test(r.result?.error ?? "") && C.rule("Low adoption").recommendation === text, JSON.stringify(r.result));
  r = await C.admin.action("saveRuleAction", [low.id, C.rulePayload(C.rule("Low adoption"), { recommendation: '=HYPERLINK("http://evil.example","x")' })]);
  t.check(A, "a recommendation that starts like a spreadsheet formula is refused", /formula/.test(r.result?.error ?? "") && C.rule("Low adoption").recommendation === text, JSON.stringify(r.result));
  r = await C.admin.action("saveRuleAction", [null, { name: "P9 no advice", points: -1, flag: "none", active: true, condition: { type: "group", op: "AND", children: [{ type: "cond", metricId: C.M.nps, cmp: "<", value: "-90" }] } }]);
  t.check(A, "a rule without a recommendation can still be saved (it is optional)", r.result?.ok && C.rule("P9 no advice")?.recommendation === "", JSON.stringify(r.result));

  // Digest
  page = html(await C.admin.get("/w/digest"));
  t.check(A, "the Digest risk table has a Recommended actions column with the rule's advice", page.includes("Recommended actions") && page.includes(text));
  const x = await C.admin.get("/api/digest/export?format=xlsx");
  const rows = xlsxRows(x.body, "Risks & Score Drops");
  const row = rows.find((w) => w.Account === "P9 Low Adoption Co");
  t.check(A, "the Digest Excel export has a 'Recommended actions' column", row && String(row["Recommended actions"]).includes(text), JSON.stringify(row));
  const csv = await C.admin.get("/api/digest/export?format=csv");
  t.check(A, "the Digest CSV export carries it too", csv.text.includes(text));
  return t.save();
}
