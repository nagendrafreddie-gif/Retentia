// PHASE 1: tenant isolation. Every user role of Ironclad Logistics (the attacker) tries to read, edit,
// delete, export and import Brightwave Analytics' data by guessing / swapping ids in URLs and request bodies.
import { Client, fd, fingerprint, q, Suite, xlsxRows, PW } from "./lib.mjs";

export async function phase1(base, dbPath, S) {
  const t = new Suite("phase1-isolation");
  const V = S.victim, X = S.attacker;
  const victimNames = new RegExp([...V.accountNames.map((n) => n.replace(/[-]/g, "\\-")), ...Object.values(V.emails).map((e) => e.replace(/\./g, "\\."))].join("|"), "i");
  const before = fingerprint(dbPath, V.tenantId);
  const roles = ["admin", "vp", "director", "csm1"];
  const C = {};
  for (const r of roles) C[r] = await Client.login(base, X.emails[r]);

  // ---------------------------------------------------------------- READ
  for (const r of roles) {
    const c = C[r];
    for (const id of V.accounts) {
      const res = await c.get(`/w/accounts/${id}`);
      t.check("Read", `${X.name} ${r}: GET /w/accounts/${id} (Brightwave account)`, res.status === 404, `HTTP ${res.status}`);
    }
    for (const u of Object.values(V.users)) {
      const res = await c.get(`/w/admin/users/${u}`);
      t.check("Read", `${r}: GET /w/admin/users/${u} (Brightwave user)`, res.status === 404 || (res.status >= 300 && res.status < 400 && res.location === "/w"), `HTTP ${res.status} ${res.location ?? ""}`);
    }
    for (const qs of [`owner=${V.users.csm1}`, `bu=${V.bus.ent}`, `family=${V.accounts[0]}`, `q=Aurora`, `role=${V.roles.csm}`, `status=red`, `hier=child`]) {
      const res = await c.get(`/api/accounts/export?${qs}`);
      const rows = res.status === 200 ? xlsxRows(res.body) : [];
      const leaked = rows.filter((x) => victimNames.test(x["Account Name"] ?? "") || victimNames.test(x["Account Owner"] ?? ""));
      t.check("Export", `${r}: accounts export ?${qs} has no Brightwave rows`, res.status === 200 && leaked.length === 0, `HTTP ${res.status}, ${rows.length} rows, ${leaked.length} Brightwave`);
    }
    for (const fmt of ["xlsx", "csv"]) {
      const res = await c.get(`/api/digest/export?format=${fmt}`);
      const txt = fmt === "csv" ? res.text : JSON.stringify(require_sheets(res.body));
      t.check("Export", `${r}: digest export .${fmt} has no Brightwave data`, res.status === 200 && !victimNames.test(txt), `HTTP ${res.status}, ${txt.length} chars`);
    }
    for (const p of [`/w`, `/w/accounts?owner=${V.users.csm1}&bu=${V.bus.ent}`, `/w/accounts?family=${V.accounts[0]}`, `/w/dashboard?bu=${V.bus.mid}`, `/w/digest`, `/w/admin/audit?q=brightwave`, `/w/admin/users`, `/w/admin/metrics`, `/w/admin/rules`, `/w/admin/org`]) {
      const res = await c.get(p);
      // the search term itself is echoed back in the search box; remove it before looking for leaks
      const echo = decodeURIComponent((p.split("q=")[1] ?? "").split("&")[0]);
      const body = echo ? res.text.split(echo).join("") : res.text;
      const leak = victimNames.test(body) || /brightwave/i.test(body);
      t.check("Read", `${r}: page ${p} shows no Brightwave data`, !leak, `HTTP ${res.status}${res.location ? " -> " + res.location : ""}, leak=${leak}`);
    }
    const tpl = await c.get("/api/template");
    t.check("Export", `${r}: import template has no Brightwave users`, !victimNames.test(JSON.stringify(tpl.status === 200 ? require_sheets(tpl.body) : "")), `HTTP ${tpl.status}`);
  }

  // ---------------------------------------------------------------- WRITE / DELETE / IMPORT (attacker admin has the most power)
  const victimMetric = V.metrics.adoption, victimRule = V.rules[0];
  const attempts = (c) => [
    ["edit Brightwave account (full form)", "saveAccountAction", [V.accounts[0], null, fd({ name: "PWNED", [`metric_${victimMetric}`]: "1" })]],
    ["edit Brightwave account metric inline", "updateMetricInlineAction", [V.accounts[1], victimMetric, null, fd({ value: "1", note: "x" })]],
    ["own account + Brightwave metric id", "updateMetricInlineAction", [X.accounts[0], victimMetric, null, fd({ value: "1" })]],
    ["delete Brightwave account", "deleteAccountAction", [V.accounts[2]]],
    ["create account owned by a Brightwave user", "saveAccountAction", [null, null, fd({ name: "Iron-owner", owner_id: String(V.users.csm1) })]],
    ["create account in a Brightwave unit", "saveAccountAction", [null, null, fd({ name: "Iron-bu", bu_id: V.bus.ent })]],
    ["create account as Child of a Brightwave Parent", "saveAccountAction", [null, null, fd({ name: "Iron-child", hierarchy_role: "child", parent_account_id: String(V.accounts[0]) })]],
    ["move own account under a Brightwave Parent", "saveAccountAction", [X.accounts[1], null, fd({ name: X.accounts_names?.[1] ?? "Granite Mutual", hierarchy_role: "child", parent_account_id: String(V.accounts[0]) })]],
    ["edit Brightwave user (name, email, admin flag)", "updateUserAction", [V.users.csm1, null, fd({ name: "pwned", email: "pwned@ironclad.demo", is_company_admin: "on" })]],
    ["reset Brightwave admin's password", "resetUserPasswordAction", [V.users.admin, null]],
    ["disable Brightwave admin", "setUserStatusAction", [V.users.admin, "disabled", null]],
    ["offboard own CSM to a Brightwave successor", "offboardUserAction", [X.users.csm2, null, fd({ to_user_id: String(V.users.csm1) })]],
    ["offboard a Brightwave CSM to own user", "offboardUserAction", [V.users.csm1, null, fd({ to_user_id: String(X.users.csm1), disable: "on", move_grants: "on" })]],
    ["grant own CSM Brightwave unit + account", "setUserGrantsAction", [X.users.csm1, null, fd({ bu_ids: [V.bus.ent], account_ids: [String(V.accounts[0])] })]],
    ["grant a Brightwave user own account", "setUserGrantsAction", [V.users.csm1, null, fd({ account_ids: [String(X.accounts[0])] })]],
    ["create user reporting to a Brightwave manager", "createUserAction", [null, fd({ name: "Spy", email: "spy1@ironclad.demo", password: PW, reports_to: String(V.users.vp) })]],
    ["create user with a Brightwave role / unit", "createUserAction", [null, fd({ name: "Spy", email: "spy2@ironclad.demo", password: PW, role_id: V.roles.csm, bu_id: V.bus.ent })]],
    ["create user with a Brightwave e-mail address", "createUserAction", [null, fd({ name: "Spy", email: V.emails.csm2, password: PW })]],
    ["rename own user to a Brightwave e-mail (account takeover)", "updateUserAction", [X.users.csm2, null, fd({ name: "x", email: V.emails.admin })]],
    ["edit Brightwave metric", "updateMetricAction", [victimMetric, null, fd({ name: "pwn", format: "number" })]],
    ["delete Brightwave metric", "deleteMetricAction", [V.metrics.sponsor, null]],
    ["reorder Brightwave metric", "moveMetricAction", [victimMetric, 1]],
    ["overwrite Brightwave rule", "saveRuleAction", [victimRule, { name: "pwn", points: -500, flag: "red", active: true, condition: { type: "cond", metricId: X.metrics.adoption, cmp: ">", value: "0" } }]],
    ["new rule on Brightwave metric", "saveRuleAction", [null, { name: "spy-rule", points: -1, flag: "none", active: true, condition: { type: "cond", metricId: victimMetric, cmp: ">", value: "0" } }]],
    ["toggle Brightwave rule", "toggleRuleAction", [victimRule]],
    ["delete Brightwave rule", "deleteRuleAction", [V.rules[1]]],
    ["rename Brightwave unit", "renameLookupAction", ["business_units", Number(V.bus.ent), null, fd({ name: "pwn" })]],
    ["rename Brightwave role", "renameLookupAction", ["roles", Number(V.roles.csm), null, fd({ name: "pwn" })]],
    ["delete Brightwave unit", "deleteLookupAction", ["business_units", Number(V.bus.mid)]],
    ["delete Brightwave role", "deleteLookupAction", ["roles", Number(V.roles.vp)]],
    ["edit Brightwave unit", "updateBuAction", [Number(V.bus.ent), null, fd({ name: "pwn" })]],
    ["create unit under a Brightwave unit", "createBuAction", [null, fd({ name: "Spy unit", parent_bu_id: V.bus.ent })]],
    ["import: Brightwave account names + Brightwave owner id + Brightwave metric id", "importAccountsAction", [{ fileName: "attack.csv", blankClears: true, rows: [{ name: V.accountNames?.[0] ?? "Aurora Health Network", ownerId: V.users.csm1, buId: Number(V.bus.ent), metrics: { [victimMetric]: { v: 1 } } }] }]],
    ["import: same-name account (no foreign ids) must land in own company", "importAccountsAction", [{ fileName: "attack2.csv", blankClears: true, rows: [{ name: "Beacon Payments", metrics: { [X.metrics.adoption]: { v: 12 } } }] }], "own"],
    ["import: link to a Brightwave Parent by name", "importAccountsAction", [{ fileName: "attack3.csv", blankClears: false, rows: [{ name: "Iron-import-child", parentName: "Aurora Health Network", metrics: {} }] }], "own"],
    ["change scoring settings (only own company can be addressed)", "updateCompanySettingsAction", [null, fd({ report_schedule: "daily", base_score: "100", green_min: "70", yellow_min: "40", renewal_window_days: "90", stale_days: "30", tenant_id: String(V.tenantId) })], "own"],
    ["recalculate all (own company only)", "recalcAllAction", [null], "own"],
  ];
  for (const r of roles) {
    for (const [label, name, args, own] of attempts(C[r])) {
      const res = await C[r].action(name, args);
      const succeeded = !!((res.result?.ok && res.result.ok !== "No changes.") || res.result?.created > 0 || res.result?.updated > 0);
      // "own" = the call is legal but may only touch the attacker's own company (proved by the fingerprint check)
      t.check("Write", `${r}: ${label}${own ? " [allowed on own data]" : ""}`, own ? true : !succeeded, `HTTP ${res.status}${res.redirect ? " redirect " + res.redirect : ""} ${JSON.stringify(res.result)?.slice(0, 160)}`);
    }
    const now = fingerprint(dbPath, V.tenantId);
    t.check("Write", `after ${r}'s ${attempts(C[r]).length} attacks every Brightwave row is byte-identical and no audit entry was written`, now.hash === before.hash && now.auditCount === before.auditCount, `before ${before.hash.slice(0, 16)}/${before.auditCount} audit rows, after ${now.hash.slice(0, 16)}/${now.auditCount}`);
  }
  // where did the same-name import go?
  const beacon = q(dbPath, "SELECT tenant_id, name FROM accounts WHERE name = 'Beacon Payments' ORDER BY tenant_id");
  t.check("Write", "same-name import created a separate Ironclad account; Brightwave's Beacon Payments untouched", beacon.length === 2 && beacon.some((b) => b.tenant_id === X.tenantId), JSON.stringify(beacon));
  const spies = q(dbPath, "SELECT email, tenant_id, reports_to, role_id FROM users WHERE email LIKE 'spy%' OR email LIKE 'pwned%'");
  t.check("Write", "no user was created or renamed with a Brightwave manager, role, unit or e-mail", spies.every((s) => s.reports_to == null && s.role_id == null), JSON.stringify(spies));
  const crossGrants = q(dbPath, "SELECT g.* FROM user_account_grants g JOIN accounts a ON a.id = g.account_id WHERE g.tenant_id != a.tenant_id UNION ALL SELECT g.* FROM user_bu_grants g JOIN business_units b ON b.id = g.bu_id WHERE g.tenant_id != b.tenant_id");
  t.check("Write", "no grant points across companies", crossGrants.length === 0, JSON.stringify(crossGrants));

  // ---------------------------------------------------------------- database-wide integrity sweep
  const sweep = {
    "account owner in another company": "SELECT a.id FROM accounts a JOIN users u ON u.id = a.owner_id WHERE u.tenant_id IS NOT a.tenant_id",
    "account unit in another company": "SELECT a.id FROM accounts a JOIN business_units b ON b.id = a.bu_id WHERE b.tenant_id != a.tenant_id",
    "child under a parent of another company": "SELECT a.id FROM accounts a JOIN accounts p ON p.id = a.parent_account_id WHERE p.tenant_id != a.tenant_id",
    "metric value on another company's account/metric": "SELECT v.account_id FROM metric_values v JOIN accounts a ON a.id = v.account_id JOIN metrics m ON m.id = v.metric_id WHERE a.tenant_id != v.tenant_id OR m.tenant_id != v.tenant_id",
    "user reports to someone in another company": "SELECT u.id FROM users u JOIN users m ON m.id = u.reports_to WHERE m.tenant_id IS NOT u.tenant_id",
    "user role/unit from another company": "SELECT u.id FROM users u LEFT JOIN roles r ON r.id = u.role_id LEFT JOIN business_units b ON b.id = u.bu_id WHERE (r.id IS NOT NULL AND r.tenant_id IS NOT u.tenant_id) OR (b.id IS NOT NULL AND b.tenant_id IS NOT u.tenant_id)",
    "score history row of another company": "SELECT h.id FROM score_history h JOIN accounts a ON a.id = h.account_id WHERE a.tenant_id != h.tenant_id",
    "audit row whose account is in another company": "SELECT l.id FROM audit_log l JOIN accounts a ON a.id = l.account_id WHERE a.tenant_id IS NOT l.tenant_id",
  };
  for (const [label, sql] of Object.entries(sweep)) { const rows = q(dbPath, sql); t.check("Integrity", `no ${label}`, rows.length === 0, `${rows.length} rows`); }

  // ---------------------------------------------------------------- anonymous / forged session
  const anon = new Client(base), forged = new Client(base, "retentia_session=0000forged; retentia_signed_in=1");
  for (const [who, c] of [["anonymous", anon], ["forged cookie", forged]]) {
    for (const p of ["/api/accounts/export", "/api/digest/export", "/api/template"]) { const r = await c.get(p); t.check("Anonymous", `${who}: ${p} -> 401`, r.status === 401, `HTTP ${r.status}`); }
    for (const p of [`/w/accounts/${V.accounts[0]}`, "/w", "/platform", "/platform/audit"]) { const r = await c.get(p); t.check("Anonymous", `${who}: ${p} redirects to sign-in`, r.status >= 300 && r.status < 400 && /login|session-expired/.test(r.location ?? ""), `HTTP ${r.status} -> ${r.location}`); }
    const r = await c.action("updateMetricInlineAction", [V.accounts[0], V.metrics.sentiment, null, fd({ value: "Detractor" })]);
    t.check("Anonymous", `${who}: server action on Brightwave account refused`, !!r.redirect, `redirect ${r.redirect}`);
  }
  // super admin who is NOT inspecting has no tenant: tenant actions bounce to the console
  const sa = await Client.login(base, "superadmin@platform.io");
  const r = await sa.action("updateMetricInlineAction", [V.accounts[0], V.metrics.sentiment, null, fd({ value: "Detractor" })]);
  t.check("Anonymous", "Super Admin (not inspecting) cannot write tenant data through workspace actions", r.redirect === "/platform", `redirect ${r.redirect}`);
  const after = fingerprint(dbPath, V.tenantId);
  t.check("Write", "FINAL: Brightwave data unchanged after the whole phase", after.hash === before.hash, `${before.hash.slice(0, 16)} -> ${after.hash.slice(0, 16)}`);
  return t.save();
}

import { XLSX } from "./lib.mjs";
function require_sheets(buf) {
  try { const wb = XLSX.read(buf); return Object.fromEntries(wb.SheetNames.map((n) => [n, XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1 })])); } catch { return buf.toString("utf8"); }
}
