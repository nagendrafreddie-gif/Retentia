// Guards against .gitignore hiding application code: every source file under app/, lib/, components/
// and scripts/ must be one git would commit. (A bare "uploads/" rule once kept the profile-photo
// route app/uploads/avatars/[file]/route.ts out of the GitHub copy and the tester copy.)
// Run: node tests/repo-files-not-ignored.mjs
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIRS = ["app", "lib", "components", "scripts"];
const EXT = /\.(ts|tsx|mjs|cjs|js|sql|css)$/;

const files = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (EXT.test(e.name)) files.push(path.relative(ROOT, p).split(path.sep).join("/"));
  }
};
for (const d of DIRS) if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d));

const GIT = ["git", "C:/Program Files/Git/cmd/git.exe"].find((g) => !spawnSync(g, ["--version"]).error) ?? "git";
const r = spawnSync(GIT, ["check-ignore", "--no-index", "--stdin"], { cwd: ROOT, input: files.join("\n"), encoding: "utf8" });
if (r.error) { console.error("could not run git:", r.error.message); process.exit(2); }
const ignored = r.stdout.split("\n").map((s) => s.trim()).filter(Boolean);

let fail = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`); if (!ok) fail++; };
check(`no source file is ignored by .gitignore (${files.length} checked)`, ignored.length === 0, ignored.join(", "));
check("profile-photo route is present", files.includes("app/uploads/avatars/[file]/route.ts"));
const stillIgnored = (p) => spawnSync(GIT, ["check-ignore", "--no-index", "-q", p], { cwd: ROOT }).status === 0;
check("uploaded files (data/uploads, root uploads/) stay ignored", stillIgnored("data/uploads/avatars/x.png") && stillIgnored("uploads/x.png"));
process.exit(fail ? 1 : 0);
