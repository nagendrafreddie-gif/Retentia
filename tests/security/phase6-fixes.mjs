// PHASE 6: proof for each Critical / High fix (and the three Medium ones Nick added), one section per finding.
// Every section runs against the same scratch database and server as phases 1-4.
import fs from "node:fs";
import path from "node:path";
import { APP, bcrypt, Client, Database, fd, freshDbPath, PW, q, SA_EMAIL, startServer, Suite } from "./lib.mjs";

export async function phase6(base, dbPath, S) {
  const t = new Suite("phase6-fixes");
  const V = S.victim;
  const rw = (fn) => { const d = new Database(dbPath); try { return fn(d); } finally { d.close(); } };
  await c1Passwords(t, base, dbPath, V, rw);
  return t.save();
}

// ---------------------------------------------------------------- C1: no published passwords; own password at first sign-in
async function c1Passwords(t, base, dbPath, V, rw) {
  const A = "C1 passwords";
  const sa = q(dbPath, "SELECT must_change_password m FROM users WHERE is_super_admin = 1")[0];
  const saFirst = q(dbPath, "SELECT COUNT(*) n FROM audit_log WHERE action = 'user.password.set_first' AND actor_email = ?", SA_EMAIL)[0].n;
  t.check(A, "the Super Admin created at first start had to choose a new password at first sign-in", sa && saFirst === 1, `password chosen at first sign-in: ${saFirst === 1 ? "yes" : "no"}`);

  const admin = await Client.login(base, V.emails.admin);
  const email = "first.login@brightwave.demo", given = "Given@2026xyz";
  let r = await admin.action("createUserAction", [null, fd({ name: "First Login", email, password: given })]);
  t.check(A, "a user created by an admin is flagged to choose their own password", q(dbPath, "SELECT must_change_password m FROM users WHERE email = ?", email)[0]?.m === 1, r.result?.ok ?? JSON.stringify(r.result));

  const raw = await new Client(base).action("loginAction", [null, fd({ email, password: given })], { page: "/login" });
  t.check(A, "first sign-in with the given password goes to 'Choose your password', not the app", raw.result?.redirectTo === "/set-password", JSON.stringify(raw.result));
  const ck = raw.setCookie.map((x) => x.split(";")[0]).find((x) => x.startsWith("retentia_session="));
  const half = new Client(base, `${ck}; retentia_signed_in=1`, email);
  let g = await half.get("/w");
  t.check(A, "before choosing a password, workspace pages redirect to /set-password", g.status >= 300 && g.status < 400 && /set-password/.test(g.location ?? ""), `HTTP ${g.status} -> ${g.location}`);
  g = await half.get("/api/accounts/export");
  t.check(A, "before choosing a password, exports are refused", g.status === 401, `HTTP ${g.status}`);
  r = await half.action("saveAccountAction", [null, null, fd({ name: "Sneaky Co" })], { page: "/w/accounts" });
  t.check(A, "before choosing a password, actions do nothing", q(dbPath, "SELECT 1 FROM accounts WHERE name = 'Sneaky Co'").length === 0, `HTTP ${r.status}`);
  g = await half.get("/set-password");
  t.check(A, "the 'Choose your password' page is shown", g.status === 200 && /Choose your password/.test(g.text), `HTTP ${g.status}`);

  const other = await new Client(base).action("loginAction", [null, fd({ email, password: given })], { page: "/login" });
  const otherCk = other.setCookie.map((x) => x.split(";")[0]).find((x) => x.startsWith("retentia_session="));
  const set = (next, confirm = next) => half.action("setNewPasswordAction", [null, fd({ next, confirm })], { page: "/set-password" });
  r = await set("Mine@2027abc", "Mine@2027abd");
  t.check(A, "mismatched confirmation is refused", /do not match/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await set("weakpass");
  t.check(A, "a weak password is refused", !!r.result?.error && !r.result?.redirectTo, JSON.stringify(r.result));
  for (const pub of ["Demo@2026", "ChangeMe@2026"]) {
    r = await set(pub);
    t.check(A, `the published password ${pub.slice(0, 3)}… can never be chosen`, /published/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  }
  r = await set(given);
  t.check(A, "re-using the password the admin gave is refused", /different/.test(r.result?.error ?? ""), JSON.stringify(r.result));
  r = await set("Mine@2027abc");
  t.check(A, "a good new password is accepted and opens the workspace", r.result?.redirectTo === "/w" && (await half.get("/w")).status === 200, JSON.stringify(r.result));
  t.check(A, "the flag is cleared and the given password no longer works",
    q(dbPath, "SELECT must_change_password m FROM users WHERE email = ?", email)[0].m === 0 &&
    !(await new Client(base).action("loginAction", [null, fd({ email, password: given })], { page: "/login" })).result?.redirectTo);
  t.check(A, "other half-finished sessions of that user are closed", (await new Client(base, `${otherCk}; retentia_signed_in=1`).get("/set-password")).status !== 200);
  t.check(A, "choosing the password is written to the audit log", q(dbPath, "SELECT 1 FROM audit_log WHERE action = 'user.password.set_first' AND actor_email = ?", email).length === 1);

  const uid = q(dbPath, "SELECT id FROM users WHERE email = ?", email)[0].id;
  r = await admin.action("resetUserPasswordAction", [uid, null]);
  const temp = /: (\S+)$/.exec(r.result?.ok ?? "")?.[1];
  const afterReset = await new Client(base).action("loginAction", [null, fd({ email, password: temp })], { page: "/login" });
  t.check(A, "after an admin reset, the temporary password only leads to 'Choose your password'", afterReset.result?.redirectTo === "/set-password", JSON.stringify(afterReset.result));
  const own = await Client.login(base, V.emails.csm1);
  r = await own.action("changeOwnPasswordAction", [null, fd({ current: (await import("./lib.mjs")).PASSWORDS.get(V.emails.csm1) ?? PW, next: "Demo@2026" })]);
  t.check(A, "a published password is refused when changing your own password too", /published/.test(r.result?.error ?? ""), JSON.stringify(r.result));

  // the one-off sweep: start a copy of this database where one account still uses a published password
  const copy = freshDbPath("c1-sweep");
  { const d = new Database(dbPath); await d.backup(copy); d.close(); }
  { const d = new Database(copy); d.prepare("UPDATE users SET password_hash = ?, must_change_password = 0 WHERE email = ?").run(bcrypt.hashSync("Demo@2026", 10), V.emails.csm2); d.prepare("DELETE FROM app_meta").run(); d.close(); }
  const srv = await startServer(copy, Number(new URL(base).port) + 7);
  try {
    await new Client(srv.base).get("/login");
    const pubLogin = await new Client(srv.base).action("loginAction", [null, fd({ email: V.emails.csm2, password: "Demo@2026" })], { page: "/login" });
    const row = q(copy, "SELECT must_change_password m FROM users WHERE email = ?", V.emails.csm2)[0];
    const files = fs.readdirSync(path.dirname(copy)).filter((f) => f.startsWith("one-time-passwords-"));
    const listed = files.some((f) => fs.readFileSync(path.join(path.dirname(copy), f), "utf8").includes(V.emails.csm2));
    t.check(A, "at start-up, an account still on a published password is locked out of it (password replaced)", !pubLogin.result?.redirectTo && row.m === 1, JSON.stringify(pubLogin.result));
    t.check(A, "its one-time replacement is written to a private file beside the database, not the log", listed && !/Once-/.test(srv.log()), files.join(", "));
    for (const f of files) fs.rmSync(path.join(path.dirname(copy), f));
  } finally { await srv.stop(); }

  // nothing published left in docs, seed scripts or code
  const hits = [];
  const walk = (p) => { if (!fs.existsSync(p)) return; const st = fs.statSync(p);
    if (st.isDirectory()) { for (const f of fs.readdirSync(p)) if (!["node_modules", ".next", "data", "tests", ".git"].includes(f) && !f.startsWith(".demo") && !f.startsWith(".reel") && !f.startsWith(".backup")) walk(path.join(p, f)); }
    else if (/\.(m?[jt]sx?|cjs|md|sql|json|ps1)$/.test(p) && st.size < 2e6) fs.readFileSync(p, "utf8").split("\n").forEach((l, i) => { if (/ChangeMe@2026|Demo@2026/.test(l) && !/PUBLISHED_PASSWORDS/.test(l)) hits.push(`${path.relative(APP, p)}:${i + 1}`); }); };
  walk(APP);
  t.check(A, "no published password left in README, manuals, seed or demo scripts (only the deny-list)", hits.length === 0, hits.slice(0, 10).join(", ") || "none");
  const dbTs = fs.readFileSync(path.join(APP, "lib", "db.ts"), "utf8");
  const fixedFallback = /SUPERADMIN_PASSWORD\s*\|\|\s*(["'`])[^"'`]*\1\s*;/; // a constant default (a random one-time value is fine)
  t.check(A, "no built-in Super Admin password fallback in the code", !fixedFallback.test(dbTs) && !fixedFallback.test(fs.readFileSync(path.join(APP, "scripts", "init-db.mjs"), "utf8")) && !fixedFallback.test(fs.readFileSync(path.join(APP, "scripts", "seed-demo.mjs"), "utf8")));
  const live = (() => { try { const d = new Database(path.join(APP, "data", "retentia.db"), { readonly: true, fileMustExist: true }); const rows = d.prepare("SELECT email, password_hash h FROM users").all(); d.close(); return rows; } catch { return null; } })();
  if (live) {
    const still = live.filter((u) => ["ChangeMe@2026", "Demo@2026"].some((pw) => bcrypt.compareSync(pw, u.h)));
    t.check(A, "LIVE database (read-only): no account still signs in with a published password", still.length === 0, `${still.length} of ${live.length}`);
  }
}
