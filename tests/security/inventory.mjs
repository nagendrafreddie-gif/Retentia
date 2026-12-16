// Lists every API route, server action and SQL statement in the app, with the guard each one uses and whether
// the SQL carries tenant_id. Writes results/inventory.md. Read-only over ../retentia.
import fs from "node:fs";
import path from "node:path";
import { APP, HERE } from "./lib.mjs";

const files = [];
const walk = (p) => { for (const f of fs.readdirSync(p)) { const q = path.join(p, f); if (fs.statSync(q).isDirectory()) walk(q); else if (/\.(ts|tsx)$/.test(f)) files.push(q); } };
["app", "lib", "components"].forEach((d) => walk(path.join(APP, d)));
files.push(path.join(APP, "proxy.ts"));
const rel = (f) => path.relative(APP, f).replace(/\\/g, "/");
const GUARDS = /require(Super|TenantAdmin|Tenant|Ctx)\(|getCtx\(/;

let md = "# Retentia inventory: routes, server actions, SQL\n\n";
// API routes
md += "## API routes and route handlers\n\n| Route | Guard | Scoping |\n|---|---|---|\n";
for (const f of files.filter((f) => /route\.ts$/.test(f))) {
  const s = fs.readFileSync(f, "utf8");
  const route = "/" + rel(f).replace(/^app\//, "").replace(/\/route\.ts$/, "");
  const guard = (s.match(GUARDS) || ["none"])[0];
  const scope = /scopedAccounts|buildDigest/.test(s) ? "accountScope(ctx) via scopedAccounts / buildDigest (tenant_id + visibility)" : /tenant\.id|ctx\.tenant/.test(s) ? "ctx.tenant.id" : /owner\.tenant_id === ctx\.tenant\.id/.test(s) ? "file owner must be same tenant or self" : "n/a";
  md += `| \`GET ${route}\` | \`${guard}\`${/isAdmin/.test(s) ? " + isAdmin" : ""} | ${scope} |\n`;
}
// server actions
md += "\n## Server actions\n\n| Action | File | Guard | How ids from the request are checked |\n|---|---|---|---|\n";
for (const f of files.filter((f) => /app[\\/]actions[\\/]/.test(f))) {
  const s = fs.readFileSync(f, "utf8");
  const re = /export async function (\w+)\(([^)]*)\)[^{]*\{([\s\S]*?)\n\}/g; let m;
  while ((m = re.exec(s))) {
    const body = m[3];
    const guard = (body.match(GUARDS) || ["NONE"])[0];
    const checks = [...new Set([...body.matchAll(/(canSeeAccount|ownedId|tenantUser|assertValidParent|assignableOwners|canEditMetric|validUsers|validBus|AND tenant_id = \?|WHERE tenant_id = \?)/g)].map((x) => x[1]))];
    md += `| \`${m[1]}(${m[2].replace(/\s+/g, " ").replace(/\|/g, "/").slice(0, 70)})\` | ${rel(f)} | \`${guard}\` | ${checks.join(", ") || "-"} |\n`;
  }
}
// pages
md += "\n## Pages\n\n| Page | Own guard | Layout guard |\n|---|---|---|\n";
for (const f of files.filter((f) => /page\.tsx$/.test(f))) {
  const s = fs.readFileSync(f, "utf8");
  const g = (s.match(GUARDS) || ["none (relies on layout)"])[0];
  const layout = rel(f).startsWith("app/platform") ? "requireSuper() in app/platform/layout.tsx" : rel(f).startsWith("app/w") ? "requireTenant() in app/w/layout.tsx" : "-";
  md += `| ${rel(f)} | \`${g}\` | ${layout} |\n`;
}
// SQL
md += "\n## Every SQL statement\n\n`tenant` = the statement itself filters or writes tenant_id. Statements without it are listed with the reason they are safe (or not).\n\n| # | Where | tenant | SQL (abridged) |\n|---|---|---|---|\n";
let n = 0, without = 0;
for (const f of files) {
  const lines = fs.readFileSync(f, "utf8").split("\n");
  lines.forEach((l, i) => {
    if (!/\.prepare\(|db\(\)\.exec\(|\.exec\("/.test(l)) return;
    let sql = l; for (let k = 1; k < 6 && !/\)\s*(\.|;|$)/.test(sql.split("prepare(")[1] ?? sql); k++) sql += " " + (lines[i + k] ?? "").trim();
    const m = /(?:prepare|exec)\(\s*([`"'])([\s\S]*?)\1/.exec(sql); const text = (m?.[2] ?? sql.trim()).replace(/\s+/g, " ");
    const scoped = /tenant_id/.test(text) || /\$\{s\.where\}|\$\{where/.test(text) || /ACCOUNT_SELECT/.test(text) && /tenant/.test(sql);
    n++; if (!scoped) without++;
    md += `| ${n} | ${rel(f)}:${i + 1} | ${scoped ? "yes" : "**no**"} | \`${text.slice(0, 140).replace(/\|/g, "/")}\` |\n`;
  });
}
md = md.replace("## Every SQL statement\n", `## Every SQL statement (${n} statements, ${without} without tenant_id in the statement)\n`);
fs.mkdirSync(path.join(HERE, "results"), { recursive: true });
fs.writeFileSync(path.join(HERE, "results", "inventory.md"), md);
console.log(`inventory: ${n} SQL statements, ${without} without tenant_id; written to results/inventory.md`);
