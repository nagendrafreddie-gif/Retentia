// Shared set-up for the feature phases (9+): each phase builds its own throw-away company through the app's
// own actions, so it does not depend on (or disturb) the two seeded companies used by phases 1-8.
import { Client, fd, q, PW, SA_EMAIL } from "./lib.mjs";

/** Creates a company with the starter metrics and rules, signs its admin in, returns ids and helpers. */
export async function newCompany(base, dbPath, name, domain) {
  const sa = await Client.login(base, SA_EMAIL);
  const r = await sa.action("createTenantAction", [null, fd({ name, plan_tier: "Growth", seat_limit: "25", admin_name: `${name} Admin`, admin_email: `admin@${domain}`, admin_password: PW })]);
  if (!r.result?.ok) throw new Error("createTenant: " + JSON.stringify(r.result));
  const tenantId = q(dbPath, "SELECT id FROM tenants WHERE name = ?", name)[0].id;
  const admin = await Client.login(base, `admin@${domain}`);
  const metric = (n) => q(dbPath, "SELECT id FROM metrics WHERE tenant_id = ? AND name = ?", tenantId, n)[0]?.id;
  const M = { adoption: metric("Adoption"), days: metric("Days to Renewal"), nps: metric("NPS"), esc: metric("Open Escalations"), sentiment: metric("Customer Sentiment"), sponsor: metric("Executive Sponsor Engaged") };
  const rule = (n) => q(dbPath, "SELECT * FROM rules WHERE tenant_id = ? AND name = ?", tenantId, n)[0];
  const acc = (n) => q(dbPath, "SELECT * FROM accounts WHERE tenant_id = ? AND name = ?", tenantId, n)[0];
  /** creates (or updates, when id is given) an account with metric values {adoption, nps, ...} */
  const saveAccount = async (accName, v = {}, id = null, extra = {}) => {
    const form = { name: accName, ...extra };
    for (const [k, val] of Object.entries(v)) form[`metric_${M[k]}`] = String(val);
    const res = await admin.action("saveAccountAction", [id, null, fd(form)]);
    if (res.result?.error) throw new Error(`saveAccount ${accName}: ${res.result.error}`);
    return acc(accName);
  };
  /** the full payload saveRuleAction expects, from the stored rule, with changes */
  const rulePayload = (row, changes = {}) => ({
    name: row.name, points: row.points, flag: row.flag, active: !!row.active, condition: JSON.parse(row.condition_json),
    recommendation: row.recommendation ?? "", ...changes,
  });
  return { tenantId, admin, sa, M, rule, acc, saveAccount, rulePayload };
}

export const html = (page) => page.text.replace(/<!-- -->/g, "").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<");
