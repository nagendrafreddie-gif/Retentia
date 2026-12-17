// PHASE 13 (2026-12-17): the additive migrations for features A-D on a database made BEFORE them.
// Builds a database from lib/schema.sql as it was at commit 185ceb6 (the last commit before the features), with
// one company, starter-named metrics, a flagged and an unflagged rule and an account; starts the app on it; and
// checks that opening it adds the new columns/table without touching existing data, and that the first request
// of the company rescores it so alerts appear. Never touches the live database.
import { execFileSync } from "node:child_process";
import { APP, bcrypt, Client, Database, freshDbPath, PW, q, startServer, Suite } from "./lib.mjs";

const OLD = "185ceb6";

export async function phase13() {
  const t = new Suite("phase13-migration");
  const A = "Migration";
  const git = process.env.GIT || "C:/Program Files/Git/cmd/git.exe";
  const oldSchema = execFileSync(git, ["show", `${OLD}:lib/schema.sql`], { cwd: APP, encoding: "utf8" });
  const dbPath = freshDbPath("migration");
  {
    const d = new Database(dbPath);
    d.exec(oldSchema);
    t.check(A, "the old schema has none of the new columns", !d.prepare("PRAGMA table_info(rules)").all().some((c) => c.name === "recommendation") && !d.prepare("PRAGMA table_info(metrics)").all().some((c) => c.name === "category"));
    const T = Number(d.prepare("INSERT INTO tenants (name, slug) VALUES ('Old Co', 'old-co')").run().lastInsertRowid);
    d.prepare("INSERT INTO users (tenant_id, email, name, password_hash, is_company_admin) VALUES (?, 'admin@old.demo', 'Old Admin', ?, 1)").run(T, bcrypt.hashSync(PW, 10));
    const m = (name, format, i) => Number(d.prepare("INSERT INTO metrics (tenant_id, name, kind, format, sort_order) VALUES (?, ?, 'quantitative', ?, ?)").run(T, name, format, i).lastInsertRowid);
    const adoption = m("Adoption", "percent", 0), nps = m("NPS", "number", 1); m("Open Escalations", "number", 2); m("Product Usage", "percent", 3); m("adoption ", "percent", 4);
    const cond = (id, cmp, v) => JSON.stringify({ type: "group", op: "AND", children: [{ type: "cond", metricId: id, cmp, value: v }] });
    d.prepare("INSERT INTO rules (tenant_id, name, condition_json, points, flag, sort_order) VALUES (?, 'Low adoption', ?, -20, 'yellow', 0)").run(T, cond(adoption, "<", "40"));
    d.prepare("INSERT INTO rules (tenant_id, name, condition_json, points, flag, sort_order) VALUES (?, 'NPS low', ?, -10, 'none', 1)").run(T, cond(nps, "<", "0"));
    const acc = Number(d.prepare("INSERT INTO accounts (tenant_id, name) VALUES (?, 'Old Account')").run(T).lastInsertRowid);
    d.prepare("INSERT INTO metric_values (tenant_id, account_id, metric_id, value_num) VALUES (?, ?, ?, 30)").run(T, acc, adoption);
    d.prepare("INSERT INTO metric_values (tenant_id, account_id, metric_id, value_num) VALUES (?, ?, ?, -5)").run(T, acc, nps);
    d.close();
  }
  const before = q(dbPath, "SELECT id, name, condition_json, points, flag FROM rules ORDER BY id");
  const srv = await startServer(dbPath, Number(process.env.MIGRATION_PORT || 3412), { SUPERADMIN_PASSWORD: PW });
  try {
    const admin = await Client.login(srv.base, "admin@old.demo"); // the sign-in opens the database (migrations)
    const first = await admin.get("/w"); // the company's first signed-in request rescores it
    const cols = (tb) => q(dbPath, `PRAGMA table_info(${tb})`).map((c) => c.name);
    t.check(A, "rules gain recommendation, raise_alert, kind, drop_points, lookback_days", ["recommendation", "raise_alert", "kind", "drop_points", "lookback_days"].every((c) => cols("rules").includes(c)), cols("rules").join(","));
    t.check(A, "metrics gain category", cols("metrics").includes("category"));
    t.check(A, "the alerts table and its indexes exist", q(dbPath, "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'alerts'").map((x) => x.name).sort().join(",") === "idx_alerts_account,idx_alerts_one_active,idx_alerts_tenant_status");
    const rules = q(dbPath, "SELECT * FROM rules ORDER BY id");
    t.check(A, "existing rules keep name, condition, points and flag", JSON.stringify(rules.map(({ id, name, condition_json, points, flag }) => ({ id, name, condition_json, points, flag }))) === JSON.stringify(before));
    t.check(A, "existing rules: no recommendation, metric type; alerts on only where the rule flags Amber/Red", rules.every((r) => r.recommendation === "" && r.kind === "metric") && rules.find((r) => r.name === "Low adoption").raise_alert === 1 && rules.find((r) => r.name === "NPS low").raise_alert === 0, JSON.stringify(rules));
    t.check(A, "existing companies get no starter score-drop rule (nothing added to their rules)", rules.length === 2);
    const cats = Object.fromEntries(q(dbPath, "SELECT name, category FROM metrics").map((x) => [x.name, x.category]));
    t.check(A, "metrics named exactly like a starter metric get its category; others stay Other", cats["Adoption"] === "adoption" && cats["NPS"] === "sentiment" && cats["Open Escalations"] === "operational" && cats["Product Usage"] === "other" && cats["adoption "] === "other", JSON.stringify(cats));
    const acc = q(dbPath, "SELECT * FROM accounts WHERE name = 'Old Account'")[0];
    const ex = acc.explain_json ? JSON.parse(acc.explain_json) : null;
    t.check(A, "the company's first request rescored it (explanation with categories)", acc.score === 70 && ex?.fired.every((f) => f.category), acc.explain_json);
    const al = q(dbPath, "SELECT * FROM alerts");
    t.check(A, "...and opened an alert for the flagged rule only", al.length === 1 && al[0].rule_name === "Low adoption" && al[0].severity === "yellow" && al[0].status === "open", JSON.stringify(al));
    t.check(A, "migration bookkeeping recorded once", q(dbPath, "SELECT key FROM app_meta WHERE key IN ('metric_categories_v1') OR key LIKE 'rescore:%'").length === 2);
    const page = await admin.get("/w/alerts");
    t.check(A, "the Overview and Alerts pages work on the migrated database", first.status === 200 && page.status === 200 && page.text.includes("Old Account"));
  } finally {
    await srv.stop();
  }
  // opening it again changes nothing (idempotent)
  const snap = JSON.stringify([q(dbPath, "SELECT * FROM rules"), q(dbPath, "SELECT * FROM metrics"), q(dbPath, "SELECT id, status FROM alerts")]);
  const srv2 = await startServer(dbPath, Number(process.env.MIGRATION_PORT || 3412), { SUPERADMIN_PASSWORD: PW });
  try { await srv2.child && (await fetch(srv2.base + "/login")); } finally { await srv2.stop(); }
  t.check(A, "opening the migrated database again changes nothing", snap === JSON.stringify([q(dbPath, "SELECT * FROM rules"), q(dbPath, "SELECT * FROM metrics"), q(dbPath, "SELECT id, status FROM alerts")]));
  return t.save();
}
