// PHASE 10 (feature B, 2026-12-17): metric categories and health drivers by category.
// Metrics carry a category (Adoption, Operational, Engagement, Sentiment, Commercial, Other); a rule takes the
// most frequent category of the metrics in its condition (tie: the first metric's). The account page shows the
// points lost/gained per category; the Dashboard charts points lost per category over the accounts in view.
import { Client, fd, q, Suite } from "./lib.mjs";
import { html, newCompany } from "./feature-helpers.mjs";

export async function phase10(base, dbPath, S) {
  const t = new Suite("phase10-categories");
  const A = "Metric categories";
  const C = await newCompany(base, dbPath, "Category Testing Co", "cats.demo");
  const cats = Object.fromEntries(q(dbPath, "SELECT name, category FROM metrics WHERE tenant_id = ? ORDER BY sort_order", C.tenantId).map((m) => [m.name, m.category]));
  t.check(A, "a new company's starter metrics get their categories", JSON.stringify(cats) === JSON.stringify({ "Adoption": "adoption", "Days to Renewal": "commercial", "NPS": "sentiment", "Open Escalations": "operational", "Customer Sentiment": "sentiment", "Executive Sponsor Engaged": "engagement" }), JSON.stringify(cats));
  const seeded = q(dbPath, "SELECT name, category FROM metrics WHERE tenant_id = ? AND name = 'Adoption'", S.victim.tenantId)[0];
  t.check(A, "the seeded company (created by the same action) has them too", seeded?.category === "adoption", JSON.stringify(seeded));

  // create / edit a metric with a category; an unknown category is refused
  let r = await C.admin.action("createMetricAction", [null, fd({ name: "Support CSAT", kind: "quantitative", format: "percent", direction: "higher", editable_by: "admin", description: "", category: "operational" })]);
  const csat = q(dbPath, "SELECT * FROM metrics WHERE tenant_id = ? AND name = 'Support CSAT'", C.tenantId)[0];
  t.check(A, "a new metric is saved with the chosen category", r.result?.ok && csat?.category === "operational", JSON.stringify(r.result));
  r = await C.admin.action("createMetricAction", [null, fd({ name: "No Category Given", kind: "quantitative", format: "number", direction: "higher", editable_by: "admin", description: "" })]);
  t.check(A, "a metric created without a category (e.g. from import) is 'Other'", q(dbPath, "SELECT category FROM metrics WHERE tenant_id = ? AND name = 'No Category Given'", C.tenantId)[0]?.category === "other", JSON.stringify(r.result));
  r = await C.admin.action("updateMetricAction", [csat.id, null, fd({ name: "Support CSAT", kind: "quantitative", format: "percent", direction: "higher", editable_by: "admin", description: "", category: "made-up" })]);
  t.check(A, "an unknown category is refused", /category/i.test(r.result?.error ?? "") && q(dbPath, "SELECT category FROM metrics WHERE id = ?", csat.id)[0].category === "operational", JSON.stringify(r.result));
  r = await C.admin.action("updateMetricAction", [csat.id, null, fd({ name: "Support CSAT", kind: "quantitative", format: "percent", direction: "higher", editable_by: "admin", description: "", category: "engagement" })]);
  t.check(A, "a metric's category can be changed", q(dbPath, "SELECT category FROM metrics WHERE id = ?", csat.id)[0].category === "engagement", JSON.stringify(r.result));
  const reg = html(await C.admin.get("/w/admin/metrics"));
  t.check(A, "the Metric Registry shows the category", reg.includes(">Engagement<") && reg.includes(">Commercial<"));

  // rule category = most frequent category in the condition; tie -> the first metric's
  const cond = (...kids) => ({ type: "group", op: "AND", children: kids });
  const c = (metricId, cmp, value) => ({ type: "cond", metricId, cmp, value });
  await C.admin.action("saveRuleAction", [null, { name: "P10 mostly sentiment", points: -7, flag: "none", active: true, condition: cond(c(C.M.adoption, "<", "90"), c(C.M.nps, "<", "50"), { type: "group", op: "OR", children: [c(C.M.sentiment, "==", "Neutral"), c(C.M.sentiment, "==", "At-Risk")] }) }]);
  await C.admin.action("saveRuleAction", [null, { name: "P10 tie", points: 3, flag: "none", active: true, condition: cond(c(C.M.esc, ">=", "1"), c(C.M.adoption, "<", "90")) }]);
  const acc = await C.saveAccount("P10 Drivers Co", { adoption: 30, nps: 10, esc: 1, sentiment: "Neutral", sponsor: "No" });
  const ex = JSON.parse(acc.explain_json);
  const catOf = (n) => ex.fired.find((f) => f.name === n)?.category;
  t.check(A, "each fired rule stores its category in the explanation", ex.fired.length >= 4 && ex.fired.every((f) => f.category), JSON.stringify(ex.fired.map((f) => [f.name, f.category])));
  t.check(A, "rule category = most frequent metric category (2 Sentiment lines vs 1 Adoption... -> Sentiment)", catOf("P10 mostly sentiment") === "sentiment", catOf("P10 mostly sentiment"));
  t.check(A, "on a tie, the first metric's category wins (Open Escalations -> Operational)", catOf("P10 tie") === "operational", catOf("P10 tie"));
  t.check(A, "starter rules: Low adoption -> Adoption, No executive sponsor engagement -> Engagement", catOf("Low adoption") === "adoption" && catOf("No executive sponsor engagement") === "engagement");

  // account page: drivers by category (lost and gained)
  const page = html(await C.admin.get(`/w/accounts/${acc.id}`));
  t.check(A, "Account page shows 'Drivers by category' with points lost per category", page.includes("Drivers by category") && /Adoption<\/span><span[^>]*>-20</.test(page), page.match(/Drivers by category[\s\S]{0,600}/)?.[0]?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
  t.check(A, "points gained are shown too (+3 Operational)", /Operational<\/span>(<span[^>]*>-?\d+<\/span>)?<span[^>]*>\+3</.test(page));

  // dashboard chart: total points lost per category + accounts affected; respects the unit filter
  await C.saveAccount("P10 Second Co", { adoption: 20, nps: 60, esc: 0, sentiment: "Positive", sponsor: "Yes" });
  const dash = html(await C.admin.get("/w/dashboard"));
  const block = dash.match(/Health drivers by category[\s\S]*?View as table[\s\S]*?<\/table>/)?.[0] ?? "";
  const cell = (label) => block.match(new RegExp(`<td[^>]*>${label}</td><td[^>]*>(\\d+)</td><td[^>]*>(\\d+)</td>`))?.slice(1).map(Number);
  t.check(A, "Dashboard has a 'Health drivers by category' chart", block.length > 0);
  t.check(A, "Adoption: 40 points lost over 2 accounts (Low adoption -20 on each)", JSON.stringify(cell("Adoption")) === "[40,2]", JSON.stringify(cell("Adoption")));
  t.check(A, "Engagement: 10 points lost over 1 account (no sponsor)", JSON.stringify(cell("Engagement")) === "[10,1]", JSON.stringify(cell("Engagement")));
  const none = html(await C.admin.get("/w/dashboard?bu=none"));
  t.check(A, "the chart follows the dashboard's unit filter", none.includes("Health drivers by category"));

  // a CSM sees only their own book in the chart (visibility unchanged): seeded company CSM2 vs the admin
  const csm = await Client.login(base, S.victim.emails.csm2);
  const mine = html(await csm.get("/w/dashboard"));
  const adminV = html(await (await Client.login(base, S.victim.emails.admin)).get("/w/dashboard"));
  const total = (h) => (h.match(/Health drivers by category[\s\S]*?View as table[\s\S]*?<\/table>/)?.[0].match(/<td[^>]*>(\d+)<\/td><td[^>]*>\d+<\/td><\/tr>/g) ?? []).reduce((s, x) => s + Number(/>(\d+)</.exec(x)[1]), 0);
  t.check(A, "a CSM's chart counts only the accounts they can see (less than the admin's)", total(mine) < total(adminV), `csm ${total(mine)} admin ${total(adminV)}`);
  return t.save();
}
