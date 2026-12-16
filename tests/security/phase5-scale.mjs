// PHASE 5: scale. Seeds 100 companies / 1,000 users / 50,000 accounts (300,000 metric values), then measures
// the main pages under concurrent load, a 5,000-row import and "Recalculate All Scores", and what happens to
// OTHER companies' response times while those run. Separate database, separate port (3420).
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { Client, Database, bcrypt, fd, freshDbPath, HERE, PW, q, startServer, Suite } from "./lib.mjs";

const PORT = Number(process.env.SCALE_PORT || 3420);
const N_TENANTS = Number(process.env.N_TENANTS || 100), USERS_PER = 10, ACCOUNTS_PER = Number(process.env.ACCOUNTS_PER || 500);
const A1 = ["Summit", "Harbor", "Cobalt", "Juniper", "Granite", "Beacon", "Aurora", "Falcon", "Willow", "Cedar", "Maple", "Orion", "Atlas", "Nimbus", "Vertex", "Quartz", "Redwood", "Silverline", "Bluefin", "Evergreen"];
const A2 = ["Analytics", "Logistics", "Health", "Payments", "Robotics", "Learning", "Energy", "Media", "Software", "Insurance"];
const CUST1 = ["Apex", "Bright", "Clear", "Delta", "Echo", "Fusion", "Global", "Horizon", "Iron", "Jet", "Kinetic", "Lumen", "Metro", "Nova", "Omni", "Prime", "Quantum", "River", "Solar", "Terra"];
const CUST2 = ["Bank", "Clinics", "Foods", "Freight", "Labs", "Motors", "Retail", "Telecom", "Travel", "Utilities", "Pharma", "Studios", "Systems", "Partners", "Group"];

function pct(a, p) { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; }
const fmt = (a) => `p50 ${pct(a, 50).toFixed(0)} ms · p95 ${pct(a, 95).toFixed(0)} ms · p99 ${pct(a, 99).toFixed(0)} ms · max ${Math.max(...a).toFixed(0)} ms`;
function rss(pid) { try { return Number(execSync(`powershell -NoProfile -Command "(Get-Process -Id ${pid}).WorkingSet64"`).toString().trim()) / 1048576; } catch { return NaN; } }

const t = new Suite("phase5-scale");
const report = { config: { tenants: N_TENANTS, usersPer: USERS_PER, accountsPer: ACCOUNTS_PER }, seed: {}, load: [], heavy: {}, notes: [] };
const dbPath = freshDbPath("scale");

// ---------------------------------------------------------------- 1. create schema + a template company through the app
let srv = await startServer(dbPath, PORT, { SUPERADMIN_PASSWORD: PW });
let sa = await Client.login(srv.base, "superadmin@platform.io");
await sa.action("createTenantAction", [null, fd({ name: "Template Co", plan_tier: "Growth", seat_limit: "20", admin_name: "T", admin_email: "admin@template.demo", admin_password: PW })]);
await srv.stop();

// ---------------------------------------------------------------- 2. bulk seed (test fixture: direct SQL is the only practical way to create 50k rows)
let s0 = Date.now();
{
  const d = new Database(dbPath);
  d.pragma("journal_mode = WAL");
  const tpl = d.prepare("SELECT id FROM tenants WHERE name = 'Template Co'").get().id;
  const tMetrics = d.prepare("SELECT * FROM metrics WHERE tenant_id = ? ORDER BY sort_order").all(tpl);
  const tRules = d.prepare("SELECT * FROM rules WHERE tenant_id = ? ORDER BY sort_order").all(tpl);
  const hash = bcrypt.hashSync(PW, 10);
  const insT = d.prepare("INSERT INTO tenants (name, slug, plan_tier, seat_limit) VALUES (?, ?, 'Growth', 20)");
  const insRole = d.prepare("INSERT INTO roles (tenant_id, name) VALUES (?, ?)");
  const insBu = d.prepare("INSERT INTO business_units (tenant_id, name) VALUES (?, ?)");
  const insU = d.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin, role_id, bu_id, reports_to) VALUES (?,?,?,?,?,?,?,?)");
  const insM = d.prepare("INSERT INTO metrics (tenant_id, name, kind, format, options_json, direction, editable_by, description, sort_order) VALUES (?,?,?,?,?,?,?,?,?)");
  const insR = d.prepare("INSERT INTO rules (tenant_id, name, condition_json, points, flag, sort_order) VALUES (?,?,?,?,?,?)");
  const insA = d.prepare("INSERT INTO accounts (tenant_id, name, owner_id, bu_id, renewal_date) VALUES (?,?,?,?,?)");
  const insV = d.prepare("INSERT INTO metric_values (tenant_id, account_id, metric_id, value_num, value_text, source, updated_by, updated_at) VALUES (?,?,?,?,?,'import',NULL,datetime('now', ?))");
  const sentiments = ["Advocate", "Positive", "Neutral", "At-Risk", "Detractor"];
  let rnd = 42; const rand = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
  d.transaction(() => {
    for (let i = 0; i < N_TENANTS; i++) {
      const name = `${A1[i % 20]} ${A2[Math.floor(i / 20) % 10]}${i >= 200 ? " " + Math.floor(i / 200) : ""}`;
      const slug = `t${i}`;
      const T = Number(insT.run(name, slug).lastInsertRowid);
      const roles = ["Company Admin", "VP of Customer Success", "Director", "CSM"].map((r) => Number(insRole.run(T, r).lastInsertRowid));
      const bus = ["Enterprise", "Mid-Market", "SMB"].map((b) => Number(insBu.run(T, b).lastInsertRowid));
      const dom = `${slug}.demo`;
      const admin = Number(insU.run(T, `admin@${dom}`, "Company Admin", hash, 1, roles[0], bus[0], null).lastInsertRowid);
      const vp = Number(insU.run(T, `vp@${dom}`, "VP Customer Success", hash, 0, roles[1], bus[0], null).lastInsertRowid);
      const dirs = [1, 2].map((k) => Number(insU.run(T, `director${k}@${dom}`, `Director ${k}`, hash, 0, roles[2], bus[k - 1], vp).lastInsertRowid));
      const csms = [1, 2, 3, 4, 5, 6].map((k) => Number(insU.run(T, `csm${k}@${dom}`, `CSM ${k}`, hash, 0, roles[3], bus[(k - 1) % 3], dirs[(k - 1) % 2]).lastInsertRowid));
      void admin;
      const mid = new Map();
      for (const m of tMetrics) mid.set(m.id, Number(insM.run(T, m.name, m.kind, m.format, m.options_json, m.direction, m.editable_by, m.description, m.sort_order).lastInsertRowid));
      for (const r of tRules) insR.run(T, r.name, r.condition_json.replace(/"metricId":(\d+)/g, (_, x) => `"metricId":${mid.get(Number(x))}`), r.points, r.flag, r.sort_order);
      const M = [...mid.values()];
      for (let a = 0; a < ACCOUNTS_PER; a++) {
        const owner = csms[a % 6];
        const days = Math.floor(rand() * 400);
        const acc = Number(insA.run(T, `${CUST1[a % 20]} ${CUST2[Math.floor(a / 20) % 15]} ${Math.floor(a / 300) + 1}`, owner, bus[a % 3], new Date(Date.now() + days * 864e5).toISOString().slice(0, 10)).lastInsertRowid);
        const age = `-${Math.floor(rand() * 60)} days`;
        insV.run(T, acc, M[0], Math.round(rand() * 100), null, age);
        insV.run(T, acc, M[1], days, null, age);
        insV.run(T, acc, M[2], Math.round(rand() * 200 - 100), null, age);
        insV.run(T, acc, M[3], Math.floor(rand() * 4), null, age);
        insV.run(T, acc, M[4], null, sentiments[Math.floor(rand() * 5)], age);
        insV.run(T, acc, M[5], rand() > 0.3 ? 1 : 0, null, age);
      }
    }
  })();
  const c = d.prepare("SELECT (SELECT COUNT(*) FROM tenants) t, (SELECT COUNT(*) FROM users) u, (SELECT COUNT(*) FROM accounts) a, (SELECT COUNT(*) FROM metric_values) v").get();
  d.close();
  report.seed = { ...c, seconds: (Date.now() - s0) / 1000 };
  t.check("Seed", `seeded ${c.t} companies, ${c.u} users, ${c.a} accounts, ${c.v} metric values`, c.a >= N_TENANTS * ACCOUNTS_PER, `${report.seed.seconds.toFixed(1)} s`);
}

srv = await startServer(dbPath, PORT, { SUPERADMIN_PASSWORD: PW });
const base = srv.base;
try {
  const tenants = q(dbPath, "SELECT id, slug FROM tenants WHERE slug GLOB 't[0-9]*' ORDER BY id");

  // ---------------------------------------------------------------- 3. initial scoring through the app (Recalculate All Scores in every company)
  const recalc = [];
  s0 = Date.now();
  for (const tn of tenants) {
    const admin = await Client.login(base, `admin@${tn.slug}.demo`);
    const r = await admin.action("recalcAllAction", [null]);
    recalc.push(r.ms);
    if (!/Recalculated/.test(r.result?.ok ?? "")) t.check("Recalc", `recalc ${tn.slug}`, false, JSON.stringify(r.result));
  }
  report.heavy.recalcPerCompany = { accounts: ACCOUNTS_PER, timings: fmt(recalc), totalSeconds: (Date.now() - s0) / 1000 };
  t.check("Recalc", `"Recalculate All Scores" for a ${ACCOUNTS_PER}-account company`, pct(recalc, 95) < 5000, `${fmt(recalc)}; all ${tenants.length} companies one after another: ${((Date.now() - s0) / 1000).toFixed(1)} s`);
  const scored = q(dbPath, "SELECT COUNT(*) n FROM accounts WHERE score IS NOT NULL")[0].n;
  t.check("Recalc", "every account has a score afterwards", scored >= N_TENANTS * ACCOUNTS_PER, `${scored} scored`);
  report.dbSizeMB = (fs.statSync(dbPath).size + (fs.existsSync(dbPath + "-wal") ? fs.statSync(dbPath + "-wal").size : 0)) / 1048576;

  // ---------------------------------------------------------------- 4. sessions for 300 users across all companies and roles
  const sessions = [];
  for (const [i, tn] of tenants.entries()) for (const who of ["admin", "director1", `csm${(i % 6) + 1}`]) sessions.push({ role: who.replace(/\d/, ""), tenant: tn, c: await Client.login(base, `${who}@${tn.slug}.demo`) });
  // accounts each session may open (admin: any in the company; leaders: their team's; CSM: own book)
  for (const s of sessions) {
    const me = q(dbPath, "SELECT id, is_company_admin FROM users WHERE email = ?", s.c.label)[0];
    s.visible = (me.is_company_admin
      ? q(dbPath, "SELECT id FROM accounts WHERE tenant_id = ? LIMIT 200", s.tenant.id)
      : q(dbPath, "WITH RECURSIVE sub(id) AS (SELECT ? UNION SELECT u.id FROM users u JOIN sub ON u.reports_to = sub.id) SELECT a.id FROM accounts a WHERE a.owner_id IN (SELECT id FROM sub) LIMIT 200", me.id)).map((x) => x.id);
  }
  const pages = [
    ["Overview /w", () => "/w"],
    ["Accounts list", () => "/w/accounts"],
    ["Accounts filtered (Red)", () => "/w/accounts?status=red"],
    ["Dashboard", () => "/w/dashboard"],
    ["Digest", () => "/w/digest"],
    ["Account detail", (s) => `/w/accounts/${s.visible[Math.floor(Math.random() * s.visible.length)]}`],
    ["Export .xlsx", () => "/api/accounts/export"],
  ];
  // single-user baseline per page and role
  const baseline = {};
  for (const [label, url] of pages) for (const role of ["admin", "csm"]) {
    const ms = [];
    for (const s of sessions.filter((x) => x.role === role).slice(0, 8)) { const r = await s.c.get(url(s)); if (r.status === 200) ms.push(r.ms); }
    baseline[`${label} (${role === "admin" ? "admin, 500 accounts" : "CSM, ~83 accounts"})`] = fmt(ms);
  }
  report.baseline = baseline;
  for (const [k, v] of Object.entries(baseline)) t.check("Baseline", `one user at a time: ${k}`, pct([Number(/p95 (\d+)/.exec(v)[1])], 50) < 2000, v);

  // ---------------------------------------------------------------- 5. concurrent load
  async function load(concurrency, seconds, mix = pages) {
    const lat = [], byPage = {}; let errors = 0, done = 0; const stopAt = Date.now() + seconds * 1000;
    await Promise.all(Array.from({ length: concurrency }, async (_, w) => {
      while (Date.now() < stopAt) {
        const s = sessions[(w * 7 + done) % sessions.length];
        const [label, url] = mix[Math.floor(Math.random() * mix.length)];
        try { const r = await s.c.get(url(s)); done++; if (r.status !== 200) errors++; lat.push(r.ms); (byPage[label] ??= []).push(r.ms); } catch { errors++; }
      }
    }));
    return { concurrency, seconds, requests: done, rps: done / seconds, errors, all: fmt(lat), p95: pct(lat, 95), byPage: Object.fromEntries(Object.entries(byPage).map(([k, v]) => [k, fmt(v)])) };
  }
  for (const c of [1, 10, 25, 50, 100]) {
    const r = await load(c, Number(process.env.LOAD_SECONDS || 20));
    r.rssMB = rss(srv.child.pid);
    report.load.push(r);
    t.check("Load", `${c} users clicking non-stop: ${r.rps.toFixed(1)} pages/s, ${r.errors} errors`, r.errors === 0 && r.p95 < 3000, `${r.all}; server memory ${r.rssMB.toFixed(0)} MB`);
  }

  // ---------------------------------------------------------------- 6. 5,000-row import while other companies work
  const victimTenant = tenants[0];
  const admin0 = await Client.login(base, `admin@${victimTenant.slug}.demo`);
  const mids = q(dbPath, "SELECT id, name FROM metrics WHERE tenant_id = ? ORDER BY sort_order", victimTenant.id);
  const owners = q(dbPath, "SELECT id FROM users WHERE tenant_id = ? AND email LIKE 'csm%'", victimTenant.id).map((x) => x.id);
  const rows = Array.from({ length: 5000 }, (_, i) => ({
    name: `Imported Customer ${String(i + 1).padStart(4, "0")}`, ownerId: owners[i % owners.length], renewal: `2027-${String((i % 12) + 1).padStart(2, "0")}-15`,
    metrics: { [mids[0].id]: { v: i % 100 }, [mids[1].id]: { v: (i * 7) % 365 }, [mids[2].id]: { v: (i % 200) - 100 }, [mids[3].id]: { v: i % 4 }, [mids[4].id]: { v: ["Advocate", "Positive", "Neutral", "At-Risk", "Detractor"][i % 5] }, [mids[5].id]: { v: i % 3 ? "Yes" : "No" } },
  }));
  const others = sessions.filter((s) => s.tenant.id !== victimTenant.id);
  async function duringHeavy(label, heavy) {
    const quiet = []; for (let i = 0; i < 20; i++) { const s = others[i % others.length]; quiet.push((await s.c.get("/w")).ms); }
    let running = true; const lat = [];
    const probes = Promise.all(Array.from({ length: 5 }, async (_, w) => { let k = w; while (running) { const s = others[(k += 5) % others.length]; lat.push((await s.c.get("/w")).ms); } }));
    const h0 = performance.now(); const res = await heavy(); const heavyMs = performance.now() - h0;
    running = false; await probes;
    report.heavy[label] = { heavyMs, quiet: fmt(quiet), during: fmt(lat), result: res.result };
    return { heavyMs, quiet, lat, res };
  }
  let h = await duringHeavy("import5000", () => admin0.action("importAccountsAction", [{ fileName: "five-thousand.csv", blankClears: false, rows }]));
  t.check("Heavy", `5,000-row import finished`, h.res.result?.created === 5000, `${(h.heavyMs / 1000).toFixed(1)} s, result ${JSON.stringify(h.res.result)?.slice(0, 120)}`);
  t.finding("Heavy", "other companies stay responsive during a 5,000-row import (Overview p95 < 1 s)", pct(h.lat, 95) < 1000, `Overview for OTHER companies: before ${fmt(h.quiet)} · during the import ${fmt(h.lat)}`);
  h = await duringHeavy("recalc5500", () => admin0.action("recalcAllAction", [null]));
  t.check("Heavy", `"Recalculate All Scores" for the now ${ACCOUNTS_PER + 5000}-account company`, /Recalculated/.test(h.res.result?.ok ?? ""), `${(h.heavyMs / 1000).toFixed(1)} s`);
  t.finding("Heavy", "other companies stay responsive during that recalculation (p95 < 1 s)", pct(h.lat, 95) < 1000, `Overview for OTHER companies during recalc: ${fmt(h.lat)}`);
  // big-company page times
  const big = {};
  for (const [label, url] of pages.slice(0, 5).concat([pages[6]])) { const ms = []; for (let i = 0; i < 3; i++) ms.push((await admin0.get(url({ tenant: victimTenant }))).ms); big[label] = fmt(ms); }
  const accountsHtml = (await admin0.get("/w/accounts")).body.length;
  report.bigCompany = { accounts: ACCOUNTS_PER + 5000, pages: big, accountsPageMB: accountsHtml / 1048576 };
  for (const [k, v] of Object.entries(big)) t.finding("Big company", `${ACCOUNTS_PER + 5000}-account company, admin: ${k} p95 < 2 s`, Number(/p95 (\d+)/.exec(v)[1]) < 2000, v);
  t.finding("Big company", "Accounts page is paginated (not every account in one page)", accountsHtml < 2 * 1048576, `one page = ${(accountsHtml / 1048576).toFixed(1)} MB of HTML for ${ACCOUNTS_PER + 5000} accounts`);
  // rule change in the big company = synchronous recalc inside the click
  const rule = q(dbPath, "SELECT id FROM rules WHERE tenant_id = ? LIMIT 1", victimTenant.id)[0].id;
  const r1 = await admin0.action("toggleRuleAction", [rule]);
  t.finding("Heavy", "switching one rule on/off in a 5,500-account company returns quickly (< 2 s)", r1.ms < 2000, `${(r1.ms / 1000).toFixed(1)} s (every account is rescored inside the click)`);
  await admin0.action("toggleRuleAction", [rule]);
  report.dbSizeAfterMB = (fs.statSync(dbPath).size + (fs.existsSync(dbPath + "-wal") ? fs.statSync(dbPath + "-wal").size : 0)) / 1048576;
  report.rssEndMB = rss(srv.child.pid);
} finally {
  fs.writeFileSync(path.join(HERE, "results", "scale-server.log"), srv.log());
  await srv.stop();
}
fs.writeFileSync(path.join(HERE, "results", "phase5-scale-report.json"), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
t.save();
