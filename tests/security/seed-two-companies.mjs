// Builds two realistic companies through the app's own server actions (no direct SQL writes):
//   Brightwave Analytics (victim)   and   Ironclad Logistics (attacker)
// each with: Company Admin, VP of Customer Success, Director (reports to VP), two CSMs (report to Director),
// two Internal Business Units, starter metrics/rules, six accounts (one Parent with a Child), metric values,
// one BU grant and one account grant.
import { Client, fd, q, PW, SA_EMAIL } from "./lib.mjs";

export const COMPANIES = {
  victim: { name: "Brightwave Analytics", domain: "brightwave.demo", accounts: ["Aurora Health Network", "Beacon Payments", "Cobalt Retail Co", "Delta Freight Lines", "Ember Learning", "Aurora Health Network - EMEA"] },
  attacker: { name: "Ironclad Logistics", domain: "ironclad.demo", accounts: ["Falcon Energy", "Granite Mutual", "Harbor Foods", "Indigo Telecom", "Juniper Media", "Falcon Energy - APAC"] },
};

export async function seed(base, dbPath) {
  const sa = await Client.login(base, SA_EMAIL);
  const out = {};
  for (const [key, c] of Object.entries(COMPANIES)) {
    const admin = `admin@${c.domain}`;
    let r = await sa.action("createTenantAction", [null, fd({ name: c.name, plan_tier: "Growth", seat_limit: "25", admin_name: `${c.name.split(" ")[0]} Admin`, admin_email: admin, admin_password: PW })]);
    if (!r.result?.ok) throw new Error("createTenant: " + JSON.stringify(r.result));
    const tenantId = q(dbPath, "SELECT id FROM tenants WHERE name = ?", c.name)[0].id;
    const A = await Client.login(base, admin);
    await A.action("createLookupAction", ["roles", null, fd({ name: "VP of Customer Success, Director, CSM" })]);
    await A.action("createBuAction", [null, fd({ name: "Enterprise, Mid-Market" })]);
    const role = (n) => String(q(dbPath, "SELECT id FROM roles WHERE tenant_id = ? AND name = ?", tenantId, n)[0].id);
    const bu = (n) => String(q(dbPath, "SELECT id FROM business_units WHERE tenant_id = ? AND name = ?", tenantId, n)[0].id);
    const uid = (e) => q(dbPath, "SELECT id FROM users WHERE email = ?", e)[0].id;
    const people = {
      vp: { name: "Valerie Price", email: `vp@${c.domain}`, role: "VP of Customer Success", mgr: null },
      director: { name: "Dev Rao", email: `director@${c.domain}`, role: "Director", mgr: "vp" },
      csm1: { name: "Casey Moore", email: `csm1@${c.domain}`, role: "CSM", mgr: "director" },
      csm2: { name: "Chris Lane", email: `csm2@${c.domain}`, role: "CSM", mgr: "director" },
    };
    const ids = { admin: uid(admin) };
    for (const [k, p] of Object.entries(people)) {
      r = await A.action("createUserAction", [null, fd({ name: p.name, email: p.email, password: PW, role_id: role(p.role), bu_id: bu("Enterprise"), reports_to: p.mgr ? String(ids[p.mgr]) : "" })]);
      if (!r.result?.ok) throw new Error(`createUser ${p.email}: ${JSON.stringify(r.result)}`);
      ids[k] = uid(p.email);
    }
    const metric = (n) => q(dbPath, "SELECT id FROM metrics WHERE tenant_id = ? AND name = ?", tenantId, n)[0].id;
    const M = { adoption: metric("Adoption"), days: metric("Days to Renewal"), nps: metric("NPS"), esc: metric("Open Escalations"), sentiment: metric("Customer Sentiment"), sponsor: metric("Executive Sponsor Engaged") };
    const owners = [ids.csm1, ids.csm1, ids.csm2, ids.csm2, ids.director, ids.csm1];
    const values = [[82, 200, 45, 0, "Advocate", "Yes"], [35, 60, -20, 3, "Detractor", "No"], [55, 120, 10, 1, "Neutral", "Yes"], [45, 30, 5, 0, "At-Risk", "Yes"], [90, 365, 60, 0, "Positive", "Yes"], [60, 150, 20, 0, "Positive", "Yes"]];
    const accIds = [];
    for (const [i, name] of c.accounts.entries()) {
      const v = values[i];
      const form = { name, owner_id: String(owners[i]), bu_id: bu(i % 2 ? "Mid-Market" : "Enterprise"), renewal_date: `2027-0${(i % 9) + 1}-15`,
        [`metric_${M.adoption}`]: String(v[0]), [`metric_${M.days}`]: String(v[1]), [`metric_${M.nps}`]: String(v[2]), [`metric_${M.esc}`]: String(v[3]), [`metric_${M.sentiment}`]: v[4], [`metric_${M.sponsor}`]: v[5] };
      if (i === 5) Object.assign(form, { hierarchy_role: "child", parent_account_id: String(accIds[0]), child_segment_label: "EMEA" });
      r = await A.action("saveAccountAction", [null, null, fd(form)]);
      if (r.result?.error) throw new Error(`saveAccount ${name}: ${r.result.error}`);
      accIds.push(q(dbPath, "SELECT id FROM accounts WHERE tenant_id = ? AND name = ?", tenantId, name)[0].id);
    }
    // cross-scope grants inside the company
    await A.action("setUserGrantsAction", [ids.csm2, null, fd({ account_ids: [String(accIds[4])] })]);
    await A.action("setUserGrantsAction", [ids.vp, null, fd({ bu_ids: [bu("Mid-Market")] })]);
    const ruleIds = q(dbPath, "SELECT id FROM rules WHERE tenant_id = ? ORDER BY id", tenantId).map((x) => x.id);
    out[key] = { ...c, accountNames: c.accounts, tenantId, users: ids, emails: { admin, ...Object.fromEntries(Object.entries(people).map(([k, p]) => [k, p.email])) }, metrics: M, accounts: accIds, rules: ruleIds,
      roles: { vp: role("VP of Customer Success"), csm: role("CSM") }, bus: { ent: bu("Enterprise"), mid: bu("Mid-Market") } };
  }
  return out;
}
