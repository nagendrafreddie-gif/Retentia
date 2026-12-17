// Renders the diagrams of docs/Retentia-Technical-Blueprint.md to PNG (HTML + Playwright):
//   node docs/tools/make-blueprint-diagrams.mjs
// Output: docs/screenshots/blueprint/*.png
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, "..", "..");
const require = createRequire(path.join(APP, "package.json"));
const { chromium } = require("playwright");
const OUT = path.join(APP, "docs", "screenshots", "blueprint");
fs.mkdirSync(OUT, { recursive: true });

const css = `
*{box-sizing:border-box} body{margin:0;font-family:Segoe UI,Arial,sans-serif;color:#0F172A;background:#fff}
.wrap{padding:28px;display:inline-block}
.row{display:flex;gap:16px;align-items:stretch}
.col{display:flex;flex-direction:column;gap:12px}
.layer{border:2px solid #CBD5E1;border-radius:12px;padding:12px 14px;background:#F8FAFC}
.layer h3{margin:0 0 8px;font-size:15px;color:#0F172A}
.box{border:1px solid #CBD5E1;border-radius:8px;background:#fff;padding:7px 10px;font-size:12.5px;line-height:1.35}
.box b{color:#0F172A} .box small{color:#475569;display:block}
.acc{border-color:#0284C7;background:#F0F9FF}
.ind{border-color:#4F46E5;background:#EEF2FF}
.warn{border-color:#E11D48;background:#FFF1F2}
.grn{border-color:#059669;background:#ECFDF5}
.arrow{text-align:center;color:#334155;font-size:13px;font-weight:600;margin:2px 0}
.title{font-size:20px;font-weight:700;margin:0 0 4px} .sub{color:#475569;font-size:13px;margin:0 0 16px}
.grid{display:grid;gap:12px}
.t{border:1.5px solid #334155;border-radius:8px;background:#fff;font-size:11.5px;min-width:200px}
.t .h{background:#0F172A;color:#fff;font-weight:700;padding:5px 8px;border-radius:6px 6px 0 0;font-size:12.5px}
.t .c{padding:3px 8px;border-top:1px solid #E2E8F0;display:flex;justify-content:space-between;gap:8px}
.t .c span:last-child{color:#64748B}
.pk{font-weight:700}.fk{color:#0369A1}
.legend{font-size:12px;color:#334155;margin-top:12px}
`;

const archHtml = `<div class="wrap" style="width:1180px">
<p class="title">Retentia: runtime architecture</p>
<p class="sub">One Next.js 16 process (Node.js) serving the browser UI and all server logic; one embedded SQLite file. No external services.</p>
<div class="layer"><h3>Browser (any modern browser)</h3>
 <div class="row">
  <div class="box" style="flex:1"><b>React 19 pages</b><small>Server-rendered HTML + small client components (forms, filter bar, importer, charts)</small></div>
  <div class="box" style="flex:1"><b>Excel / CSV parsing in the browser</b><small>SheetJS (@e965/xlsx): only mapped values are sent to the server</small></div>
  <div class="box" style="flex:1"><b>Cookies</b><small>retentia_session (httpOnly, 10-min sliding) · retentia_signed_in marker</small></div>
 </div></div>
<div class="arrow">▼ HTTPS (reverse proxy / Cloudflare tunnel in testing) · page requests, Server Action POSTs, /api downloads ▼</div>
<div class="layer" style="background:#F1F5F9"><h3>Next.js 16 server (App Router, Node.js runtime) · next start</h3>
 <div class="row">
  <div class="col" style="flex:1">
   <div class="box acc"><b>proxy.ts</b><small>Request gate: no cookie → /login or /session-expired; slides cookie</small></div>
   <div class="box acc"><b>next.config.ts</b><small>Security headers: CSP, HSTS, X-Frame-Options, nosniff, Permissions-Policy, COOP</small></div>
   <div class="box acc"><b>instrumentation.ts</b><small>Hourly data-retention check</small></div>
  </div>
  <div class="col" style="flex:1.25">
   <div class="box ind"><b>UI routes</b><small>/login · /set-password · /mfa · /platform/* (Super Admin) · /w/* (company workspace) · /w/admin/* (Company Admin)</small></div>
   <div class="box ind"><b>Server Actions</b> app/actions/*.ts<small>auth · platform · org · accounts · import · config · profile. Every write re-checks identity and permission</small></div>
   <div class="box ind"><b>API routes</b><small>/api/accounts/export · /api/digest/export · /api/template · /uploads/avatars/[file]</small></div>
  </div>
  <div class="col" style="flex:1.35">
   <div class="box"><b>Identity &amp; sessions</b> lib/auth.ts, login-guard.ts, totp.ts<small>staged sign-in, lockout, Super Admin TOTP, impersonation</small></div>
   <div class="box"><b>Visibility</b> lib/scope.ts, bu.ts, hierarchy.ts<small>recursive-CTE scoping, always bound to tenant_id</small></div>
   <div class="box"><b>Scoring</b> lib/scoring.ts, metric-utils.ts, status.ts<small>rules → points + flags → Green / Amber / Red; score drops; alerts; time-sliced and daily rescoring</small></div>
   <div class="box"><b>Data rules</b> lib/dates.ts, text-input.ts, renewal-sync.ts, plans.ts, retention.ts, audit.ts</div>
  </div>
 </div></div>
<div class="arrow">▼ better-sqlite3 (synchronous, in-process) ▼</div>
<div class="row">
 <div class="box grn" style="flex:2"><b>data/retentia.db</b> (SQLite, WAL mode, foreign keys ON)<small>16 tables · every customer row carries tenant_id · additive migrations on start (lib/db.ts)</small></div>
 <div class="box grn" style="flex:1"><b>data/uploads/avatars/</b><small>profile photos</small></div>
 <div class="box grn" style="flex:1"><b>data/backups/ · data/archives/</b><small>verified backups · pre-deletion archives</small></div>
</div>
<div class="arrow">▲ server console only ▲</div>
<div class="row">
 <div class="box warn" style="flex:1"><b>scripts/</b><small>init-db · seed-demo · backup · restore-test · restore · recover-superadmin (Recover-Super-Admin.cmd)</small></div>
 <div class="box warn" style="flex:1"><b>tests/security/</b><small>7-phase test pack against a scratch copy on its own port</small></div>
</div></div>`;

const flowHtml = `<div class="wrap" style="width:1180px">
<p class="title">Sign-in and request flow</p>
<p class="sub">Every page and every Server Action ends in getCtx() (lib/auth.ts), the authoritative check.</p>
<div class="row" style="align-items:center">
 <div class="box ind" style="flex:1"><b>1 · /login</b><small>loginAction: lockout check (login_attempts), bcrypt compare (dummy hash for unknown e-mails), user active, company active, audit auth.login.*</small></div>
 <div class="arrow">→</div>
 <div class="box ind" style="flex:1"><b>2 · session row</b><small>stage = 'password' if must_change_password · else 'mfa' for the Super Admin · else NULL</small></div>
 <div class="arrow">→</div>
 <div class="box ind" style="flex:1"><b>3 · /set-password</b><small>setNewPasswordAction: policy, ≠ given, not published; closes other sessions</small></div>
 <div class="arrow">→</div>
 <div class="box ind" style="flex:1"><b>4 · /mfa</b> (Super Admin)<small>enrol once · verifyMfaAction: RFC 6238, no replay, 5 wrong = lock</small></div>
 <div class="arrow">→</div>
 <div class="box grn" style="flex:.8"><b>5 · stage NULL</b><small>/platform or /w</small></div>
</div>
<div style="height:18px"></div>
<div class="row" style="align-items:center">
 <div class="box acc" style="flex:1"><b>Request</b><small>browser sends retentia_session</small></div>
 <div class="arrow">→</div>
 <div class="box acc" style="flex:1"><b>proxy.ts</b><small>cookie present? slide maxAge 600 s · else redirect</small></div>
 <div class="arrow">→</div>
 <div class="box acc" style="flex:1.2"><b>getCtx()</b><small>row exists · not expired · active within 600 s · stage NULL · user active · tenant active (or Super Admin inspecting) · slides last_activity · daily renewal countdown</small></div>
 <div class="arrow">→</div>
 <div class="box acc" style="flex:1"><b>require*()</b><small>requireSuper · requireTenant · requireTenantAdmin</small></div>
 <div class="arrow">→</div>
 <div class="box acc" style="flex:1"><b>accountScope()</b><small>SQL WHERE for what this user may see</small></div>
</div></div>`;

const T = (name, cols) => `<div class="t"><div class="h">${name}</div>${cols.map(([c, k, ty]) => `<div class="c"><span class="${k}">${c}</span><span>${ty}</span></div>`).join("")}</div>`;
const erHtml = `<div class="wrap" style="width:1280px">
<p class="title">Database schema (SQLite) · entity relationships</p>
<p class="sub">Bold = primary key · blue = foreign key. Every customer table carries tenant_id → tenants.id ON DELETE CASCADE.</p>
<div class="grid" style="grid-template-columns:repeat(5,1fr);align-items:start">
${T("tenants", [["id", "pk", "INTEGER"], ["name / slug", "", "TEXT"], ["status", "", "active|suspended"], ["plan_tier / seat_limit", "", ""], ["report_schedule", "", "daily|weekly|monthly"], ["base_score, green_min, yellow_min", "", "INTEGER"], ["renewal_window_days, stale_days", "", "INTEGER"], ["retention_days, suspended_at", "", "retention"]])}
${T("users", [["id", "pk", "INTEGER"], ["tenant_id", "fk", "NULL = Super Admin"], ["email (unique, nocase)", "", "TEXT"], ["password_hash", "", "bcrypt"], ["is_super_admin, is_company_admin", "", "0/1"], ["role_id → roles", "fk", ""], ["bu_id → business_units", "fk", ""], ["reports_to → users", "fk", "hierarchy"], ["status", "", "active|disabled"], ["profile: designation … avatar_url", "", ""], ["must_change_password, mfa_*", "", "security"]])}
${T("accounts", [["id", "pk", "INTEGER"], ["tenant_id", "fk", ""], ["name (unique per tenant)", "", "TEXT"], ["owner_id → users", "fk", ""], ["bu_id → business_units", "fk", ""], ["parent_account_id → accounts", "fk", "Parent/Child"], ["child_dimension_type, child_segment_label", "", ""], ["renewal_date", "", "YYYY-MM-DD"], ["score, status, explain_json", "", "scoring"]])}
${T("metrics", [["id", "pk", "INTEGER"], ["tenant_id", "fk", ""], ["name", "", "TEXT"], ["kind", "", "quant|qual"], ["format", "", "5 formats"], ["options_json, direction", "", ""], ["editable_by", "", "admin|csm"], ["category", "", "6 categories"], ["sort_order", "", ""]])}
${T("rules", [["id", "pk", "INTEGER"], ["tenant_id", "fk", ""], ["name", "", "TEXT"], ["condition_json", "", "AND/OR tree"], ["points", "", "INTEGER"], ["flag", "", "none|yellow|red"], ["active, sort_order", "", ""], ["recommendation, raise_alert", "", "action, 0/1"], ["kind, drop_points, lookback_days", "", "metric|score_drop"]])}
${T("alerts", [["id", "pk", ""], ["tenant_id, account_id", "fk", "CASCADE"], ["rule_id → rules", "fk", "SET NULL"], ["kind, severity", "", "rule|score_drop · red|yellow|info"], ["status", "", "open|ack|resolved|suppressed"], ["trigger_summary, recommendation, category", "", ""], ["who/when, resolution_*, suppression_*", "", ""], ["one active per (account, rule)", "", "partial unique"]])}
${T("sessions", [["token", "pk", "64 hex"], ["user_id → users", "fk", "CASCADE"], ["impersonate_tenant_id", "fk", "SET NULL"], ["expires_at, last_activity", "", ""], ["stage", "", "NULL|password|mfa"]])}
${T("roles", [["id", "pk", ""], ["tenant_id", "fk", ""], ["name", "", "unique per tenant"]])}
${T("business_units", [["id", "pk", ""], ["tenant_id", "fk", ""], ["name", "", "unique per tenant"], ["parent_bu_id → business_units", "fk", "nesting"], ["country, industry_sector", "", ""]])}
${T("metric_values", [["(account_id, metric_id)", "pk", ""], ["tenant_id", "fk", ""], ["value_num / value_text", "", ""], ["source", "", "manual|import|renewal_date"], ["updated_by → users, updated_at", "fk", ""]])}
${T("score_history", [["id", "pk", ""], ["tenant_id, account_id", "fk", ""], ["score, status", "", ""], ["recorded_at", "", ""]])}
${T("user_bu_grants", [["(user_id, bu_id)", "pk", ""], ["tenant_id", "fk", ""]])}
${T("user_account_grants", [["(user_id, account_id)", "pk", ""], ["tenant_id", "fk", ""]])}
${T("audit_log", [["id", "pk", ""], ["scope", "", "platform|company"], ["tenant_id, account_id", "fk", ""], ["actor_id, actor_email", "", ""], ["via_impersonation", "", "0/1"], ["action, details, created_at", "", ""]])}
${T("login_attempts", [["key", "pk", "email:… | ip:…"], ["fails, window_start", "", ""], ["locked_until", "", ""]])}
${T("platform_settings · app_meta", [["platform_settings.id = 1", "pk", "brand_name, brand_domain"], ["app_meta.key", "pk", "one-off steps, daily countdown, daily rescore"]])}
</div>
<p class="legend">Relationships: tenants 1─* users, roles, business_units, accounts, metrics, rules, audit_log · users 1─* accounts (owner) · users 1─* users (reports_to) · accounts 1─* accounts (Parent → Child, two levels) · business_units 1─* business_units (nesting) · accounts *─* metrics through metric_values · users *─* business_units / accounts through grants · accounts 1─* score_history, alerts · rules 1─* alerts</p>
</div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });
for (const [name, body] of [["architecture", archHtml], ["sign-in-request-flow", flowHtml], ["database-er", erHtml]]) {
  await page.setContent(`<html><head><style>${css}</style></head><body>${body}</body></html>`);
  const el = page.locator(".wrap");
  await el.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log("wrote", name);
}
await browser.close();
