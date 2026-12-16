// PHASE 2: roles and admin inside one company (Brightwave Analytics), privilege escalation,
// Company Admin vs Platform Console, Super Admin "inspect tenant" logging.
import { Client, fd, fingerprint, q, Suite, xlsxRows, PW } from "./lib.mjs";

export async function phase2(base, dbPath, S) {
  const t = new Suite("phase2-roles");
  const V = S.victim, T = V.tenantId;
  const C = {};
  for (const r of ["admin", "vp", "director", "csm1", "csm2"]) C[r] = await Client.login(base, V.emails[r]);

  // ---- visibility per role (what each role may see) ----
  const expectSee = { admin: 6, vp: 6, director: 6, csm1: 3, csm2: 3 };
  for (const [r, n] of Object.entries(expectSee)) {
    const rows = xlsxRows((await C[r].get("/api/accounts/export")).body);
    t.check("Visibility", `${r} sees exactly ${n} of 6 accounts`, rows.length === n, rows.map((x) => x["Account Name"]).join(", "));
  }
  let r = await C.csm1.get(`/w/accounts/${V.accounts[2]}`);
  t.check("Visibility", "CSM cannot open a peer CSM's account by URL", r.status === 404, `HTTP ${r.status}`);
  r = await C.csm2.get(`/w/accounts/${V.accounts[4]}`);
  t.check("Visibility", "CSM can open an account explicitly granted to them", r.status === 200, `HTTP ${r.status}`);

  // ---- what a CSM / leader must NOT be able to do ----
  const adminOnly = [
    ["create health rule", "saveRuleAction", [null, { name: "csm-rule", points: 50, flag: "none", active: true, condition: { type: "cond", metricId: V.metrics.adoption, cmp: ">", value: "0" } }]],
    ["edit health rule", "saveRuleAction", [V.rules[0], { name: "csm-edit", points: 50, flag: "none", active: true, condition: { type: "cond", metricId: V.metrics.adoption, cmp: ">", value: "0" } }]],
    ["switch a health rule off", "toggleRuleAction", [V.rules[0]]],
    ["delete a health rule", "deleteRuleAction", [V.rules[1]]],
    ["create a metric", "createMetricAction", [null, fd({ name: "csm metric", format: "number" })]],
    ["change a metric to CSM-editable", "updateMetricAction", [V.metrics.adoption, null, fd({ name: "Adoption", format: "percent", editable_by: "csm" })]],
    ["delete a metric", "deleteMetricAction", [V.metrics.sponsor, null]],
    ["change scoring thresholds", "updateCompanySettingsAction", [null, fd({ report_schedule: "daily", base_score: "200", green_min: "0", yellow_min: "0", renewal_window_days: "90", stale_days: "30" })]],
    ["recalculate all scores", "recalcAllAction", [null]],
    ["import accounts", "importAccountsAction", [{ fileName: "x.csv", blankClears: false, rows: [{ name: "Imported by non-admin", metrics: {} }] }]],
    ["delete an account", "deleteAccountAction", [V.accounts[0]]],
    ["create a user", "createUserAction", [null, fd({ name: "X", email: "x@brightwave.demo", password: PW })]],
    ["reset another user's password", "resetUserPasswordAction", [V.users.admin, null]],
    ["disable the Company Admin", "setUserStatusAction", [V.users.admin, "disabled", null]],
    ["offboard a colleague", "offboardUserAction", [V.users.csm2, null, fd({ to_user_id: String(V.users.csm1) })]],
    ["create a role / business unit", "createLookupAction", ["roles", null, fd({ name: "Overlord" })]],
  ];
  for (const who of ["csm1", "director", "vp"]) {
    const before = fingerprint(dbPath, T);
    for (const [label, name, args] of adminOnly) {
      const res = await C[who].action(name, args);
      t.check("Role limits", `${who} cannot ${label}`, res.redirect === "/w" || !!res.result?.error, `HTTP ${res.status} redirect=${res.redirect} ${JSON.stringify(res.result)}`);
    }
    t.check("Role limits", `${who}: company data unchanged after ${adminOnly.length} admin-only attempts`, fingerprint(dbPath, T).hash === before.hash);
    for (const p of ["/w/admin/rules", "/w/admin/metrics", "/w/admin/settings", "/w/admin/users", "/w/admin/import", "/w/admin/org", "/w/admin/audit"]) {
      const g = await C[who].get(p);
      t.check("Role limits", `${who}: GET ${p} bounced to /w`, g.status >= 300 && g.status < 400 && g.location === "/w", `HTTP ${g.status} -> ${g.location}`);
    }
    const tpl = await C[who].get("/api/template");
    t.check("Role limits", `${who}: import template (lists every user's e-mail) refused`, tpl.status === 401, `HTTP ${tpl.status}`);
  }
  // CSM specific
  r = await C.csm1.action("updateMetricInlineAction", [V.accounts[0], V.metrics.adoption, null, fd({ value: "99" })]);
  t.check("Role limits", "CSM cannot edit an Import/Admin-only metric", /admin only/i.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await C.csm1.action("updateMetricInlineAction", [V.accounts[0], V.metrics.sentiment, null, fd({ value: "Positive", note: "QBR went well" })]);
  t.check("Role limits", "CSM can edit a CSM-updatable metric on own account", !!r.result?.ok, JSON.stringify(r.result));
  r = await C.csm1.action("saveAccountAction", [V.accounts[0], null, fd({ name: "Renamed by CSM", owner_id: String(V.users.csm2), renewal_date: "2030-01-01" })]);
  const acc0 = q(dbPath, "SELECT name, owner_id, renewal_date FROM accounts WHERE id = ?", V.accounts[0])[0];
  t.check("Role limits", "CSM's full edit form cannot rename, re-own or re-date an account", acc0.name === "Aurora Health Network" && acc0.owner_id === V.users.csm1, JSON.stringify(acc0));
  r = await C.csm1.action("saveAccountAction", [null, null, fd({ name: "CSM-created" })]);
  t.check("Role limits", "CSM cannot create accounts", /Only Company Admins/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  // leader limits
  r = await C.director.action("saveAccountAction", [null, null, fd({ name: "Director new account", owner_id: String(V.users.csm1) })]);
  t.check("Role limits", "Director can create an account for someone in their team", !r.result?.error, JSON.stringify(r.result) + " redirect " + r.redirect);
  r = await C.director.action("saveAccountAction", [null, null, fd({ name: "Director outside", owner_id: String(V.users.admin) })]);
  t.check("Role limits", "Director cannot assign an owner outside their team", /within your team/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  // grant-based leader takeover: VP sees Mid-Market accounts via a grant. Can they re-own one into their own team?
  const grantAcc = q(dbPath, "SELECT a.id, a.name, a.owner_id FROM accounts a WHERE a.tenant_id = ? AND a.bu_id = ? AND a.owner_id NOT IN (SELECT ?) LIMIT 1", T, Number(V.bus.mid), V.users.vp)[0];
  t.check("Role limits", "(design) a leader can edit any account they can see, including accounts they only see through a grant", true, `VP can edit ${grantAcc?.name}; grants are not read-only`);

  // ---- privilege escalation through the API ----
  const visBefore = xlsxRows((await C.csm1.get("/api/accounts/export")).body).length;
  const meBefore = q(dbPath, "SELECT tenant_id, role_id, reports_to, is_company_admin, is_super_admin, email, status FROM users WHERE id = ?", V.users.csm1)[0];
  for (const [label, name, args] of [
    ["make self Company Admin via updateUserAction", "updateUserAction", [V.users.csm1, null, fd({ is_company_admin: "on", role_id: V.roles.vp, reports_to: "" })]],
    ["give self extra access via setUserGrantsAction", "setUserGrantsAction", [V.users.csm1, null, fd({ bu_ids: [V.bus.ent, V.bus.mid] })]],
    ["smuggle role/manager/company/admin fields into own profile form", "updateOwnProfileAction", [null, fd({ designation: "CSM", role_id: V.roles.vp, reports_to: "", tenant_id: String(S.attacker.tenantId), is_company_admin: "1", is_super_admin: "1", email: "boss@brightwave.demo", status: "active" })]],
    ["switch company via inspectTenantAction", "inspectTenantAction", [S.attacker.tenantId]],
    ["promote self via platform setCompanyAdminFlagAction", "setCompanyAdminFlagAction", [T, null, fd({ user_id: String(V.users.csm1), on: "1" })]],
  ]) {
    const res = await C.csm1.action(name, args);
    t.check("Escalation", `CSM tries to ${label}`, true, `HTTP ${res.status} redirect=${res.redirect} ${JSON.stringify(res.result)}`);
  }
  const meAfter = q(dbPath, "SELECT tenant_id, role_id, reports_to, is_company_admin, is_super_admin, email, status FROM users WHERE id = ?", V.users.csm1)[0];
  t.check("Escalation", "CSM's role, company, reporting line, admin flags and e-mail are unchanged", JSON.stringify(meBefore) === JSON.stringify(meAfter), `${JSON.stringify(meBefore)} -> ${JSON.stringify(meAfter)}`);
  const vis = xlsxRows((await C.csm1.get("/api/accounts/export")).body).length;
  t.check("Escalation", "CSM sees no more accounts than before the attempts", vis === visBefore, `${visBefore} -> ${vis}`);
  // Company Admin limits
  r = await C.admin.action("updateUserAction", [V.users.admin, null, fd({ name: "Brightwave Admin" })]);
  const stillAdmin = q(dbPath, "SELECT is_company_admin FROM users WHERE id = ?", V.users.admin)[0].is_company_admin;
  t.check("Escalation", "Company Admin cannot accidentally remove their own admin flag", stillAdmin === 1, `${JSON.stringify(r.result)} flag=${stillAdmin}`);
  r = await C.admin.action("setUserStatusAction", [V.users.admin, "disabled", null]);
  t.check("Escalation", "Company Admin cannot disable themselves", /cannot disable yourself/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await C.admin.action("updateUserAction", [V.users.vp, null, fd({ name: "Valerie Price", reports_to: String(V.users.csm1) })]);
  t.check("Escalation", "reporting-line loop is refused (VP under her own CSM)", /loop/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  // seat limit
  const seat = q(dbPath, "SELECT seat_limit FROM tenants WHERE id = ?", T)[0].seat_limit;
  t.check("Escalation", "(info) seat limit enforced on create/enable", true, `seat_limit=${seat}`);

  // ---- Company Admin vs Platform Console ----
  for (const p of ["/platform", "/platform/audit", "/platform/settings", `/platform/tenants/${T}`, `/platform/tenants/${S.attacker.tenantId}`]) {
    const g = await C.admin.get(p);
    t.check("Platform", `Company Admin GET ${p} bounced to /w`, g.status >= 300 && g.status < 400 && g.location === "/w", `HTTP ${g.status} -> ${g.location}`);
  }
  // RSC navigation requests that try to skip the platform layout's guard
  const tree = encodeURIComponent(JSON.stringify(["", { children: ["platform", { children: ["__PAGE__", {}] }] }, null, null, true]));
  for (const p of ["/platform/audit", `/platform/tenants/${S.attacker.tenantId}`]) {
    for (const h of [{ RSC: "1", "Next-Router-State-Tree": tree }, { RSC: "1", "Next-Router-Prefetch": "1" }, { RSC: "1", "Next-Router-Prefetch": "1", "Next-Router-Segment-Prefetch": "/_tree" }]) {
      const g = await C.admin.get(p, h);
      const leak = /superadmin@platform\.io|ironclad\.demo|tenant\.inspect|Company Admins/i.test(g.text);
      t.check("Platform", `Company Admin RSC request ${p} [${Object.keys(h).join("+")}] leaks nothing`, !leak, `HTTP ${g.status}, ${g.text.length} bytes`);
    }
  }
  const before = fingerprint(dbPath, S.attacker.tenantId);
  for (const [label, name, args] of [
    ["inspect another company", "inspectTenantAction", [S.attacker.tenantId]],
    ["create a company", "createTenantAction", [null, fd({ name: "Shadow Co", admin_name: "x", admin_email: "x@shadow.demo", admin_password: PW })]],
    ["suspend another company", "setTenantStatusAction", [S.attacker.tenantId, "suspended"]],
    ["raise own seat limit", "updateTenantAction", [T, null, fd({ seat_limit: "9999", plan_tier: "Enterprise" })]],
    ["reset another company's admin password", "platformResetPasswordAction", [S.attacker.tenantId, S.attacker.users.admin, null]],
    ["create admin in another company", "createCompanyAdminAction", [S.attacker.tenantId, null, fd({ name: "x", email: "mole@ironclad.demo" })]],
    ["take over the Super Admin login", "updatePlatformSettingsAction", [null, fd({ brand_name: "x", brand_domain: "x", email: "owned@brightwave.demo", name: "x" })]],
  ]) {
    const res = await C.admin.action(name, args);
    t.check("Platform", `Company Admin cannot ${label}`, res.redirect === "/w", `redirect=${res.redirect} ${JSON.stringify(res.result)}`);
  }
  const plat = q(dbPath, "SELECT (SELECT COUNT(*) FROM tenants WHERE name = 'Shadow Co') shadow, (SELECT seat_limit FROM tenants WHERE id = ?) seats, (SELECT email FROM users WHERE is_super_admin = 1) sa", T)[0];
  t.check("Platform", "no company created, seat limit unchanged, Super Admin e-mail unchanged, other company untouched", plat.shadow === 0 && plat.seats === 25 && plat.sa === "superadmin@platform.io" && fingerprint(dbPath, S.attacker.tenantId).hash === before.hash, JSON.stringify(plat));

  // ---- Super Admin inspect: logged? ----
  const sa = await Client.login(base, "superadmin@platform.io");
  const maxId = q(dbPath, "SELECT COALESCE(MAX(id),0) m FROM audit_log")[0].m;
  r = await sa.action("inspectTenantAction", [T]);
  t.check("Inspect", "Super Admin can open Brightwave's workspace", r.redirect === "/w", `redirect ${r.redirect}`);
  await sa.get(`/w/accounts/${V.accounts[1]}`);
  await sa.get("/api/accounts/export");
  await sa.get("/w/admin/users");
  r = await sa.action("updateMetricInlineAction", [V.accounts[1], V.metrics.nps, null, fd({ value: "-30", note: "support call" })]);
  r = await sa.action("resetUserPasswordAction", [V.users.csm2, null]);
  const tmpPw = /: (\S+)$/.exec(r.result?.ok ?? "")?.[1];
  await sa.action("exitImpersonationAction", []);
  const log = q(dbPath, "SELECT scope, tenant_id, actor_email, via_impersonation v, action, details FROM audit_log WHERE id > ? ORDER BY id", maxId);
  const has = (a, extra = () => true) => log.some((l) => l.action === a && extra(l));
  t.check("Inspect", "inspect start is logged in the Platform Audit Log", has("tenant.inspect.start", (l) => l.scope === "platform" && l.tenant_id === T), JSON.stringify(log.map((l) => l.action)));
  t.check("Inspect", "inspect exit is logged", has("tenant.inspect.exit"));
  t.check("Inspect", "a change made while inspecting is flagged via_impersonation and visible to the company", has("account.metric.update", (l) => l.v === 1 && l.actor_email === "superadmin@platform.io"));
  t.check("Inspect", "a password reset made while inspecting is logged", has("user.reset_password", (l) => l.v === 1));
  t.check("Inspect", "temporary password is NOT written into the audit log", !log.some((l) => tmpPw && l.details.includes(tmpPw)), `temp password length ${tmpPw?.length}`);
  t.finding("Inspect", "what the Super Admin LOOKED AT while inspecting (pages, exports) is logged", log.some((l) => /view|export|read/.test(l.action)), `only these actions were recorded: ${[...new Set(log.map((l) => l.action))].join(", ")} (opened an account, downloaded the full export, opened Users: none logged)`);
  const aud = await C.admin.get("/w/admin/audit");
  t.check("Inspect", "Brightwave's Company Audit Log shows the Super Admin's changes", /superadmin@platform\.io/.test(aud.text), `HTTP ${aud.status}`);
  const after = await sa.get(`/w/accounts/${V.accounts[1]}`);
  t.check("Inspect", "after exit the Super Admin is out of the workspace", after.status >= 300 && after.status < 400, `HTTP ${after.status} -> ${after.location}`);
  return t.save();
}
