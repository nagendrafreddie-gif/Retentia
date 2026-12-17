// Writes docs/Retentia-Source-Code-Listing.md: every application source file in full, for the
// Technical Blueprint. Password-like literals are replaced with [redacted].
//   node docs/tools/make-source-listing.mjs && node docs/tools/build-manual.mjs docs/Retentia-Source-Code-Listing.md
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ROOT_FILES = ["package.json", "next.config.ts", "proxy.ts", "instrumentation.ts", "tsconfig.json", "postcss.config.mjs"];
const DIRS = ["app", "components", "lib"];
const SCRIPTS = ["init-db.mjs", "seed-demo.mjs", "backup.mjs", "restore-test.mjs", "restore.mjs", "recover-superadmin.mjs", "Recover-Super-Admin.cmd", "recover-superadmin.ps1", "reset-superadmin-mfa.mjs"];
const EXT = /\.(ts|tsx|sql|css|mjs|cmd|ps1|json)$/;

const walk = (d) => fs.readdirSync(path.join(APP, d), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
  .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : EXT.test(e.name) ? [path.join(d, e.name)] : []));
const files = [...ROOT_FILES, ...DIRS.flatMap(walk), ...SCRIPTS.map((s) => path.join("scripts", s))]
  .filter((f) => fs.existsSync(path.join(APP, f))).map((f) => f.split(path.sep).join("/"));

const redact = (src) => src
  .replace(/\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}/g, "[redacted bcrypt hash]")
  .replace(/(PUBLISHED_PASSWORDS\s*=\s*)\[[^\]]*\]/, '$1[/* [redacted]: passwords printed in older documents */]')
  .replace(/"[A-Za-z][A-Za-z0-9-]*@20\d\d[A-Za-z0-9!]*"/g, '"[redacted]"');
const lang = (f) => ({ ts: "ts", tsx: "tsx", sql: "sql", css: "css", mjs: "js", json: "json", ps1: "powershell", cmd: "bat" })[f.split(".").pop()] ?? "";

let total = 0;
const parts = files.map((f) => {
  const src = redact(fs.readFileSync(path.join(APP, f), "utf8")).replace(/\r\n/g, "\n").replace(/\n+$/, "");
  const n = src.split("\n").length; total += n;
  return { f, n, body: `### ${f}\n\n${n} lines\n\n\`\`\`${lang(f)}\n${src.replace(/```/g, "ʼʼʼ")}\n\`\`\`\n` };
});

const groups = [["Root configuration", (f) => !f.includes("/")], ["app/", (f) => f.startsWith("app/")], ["components/", (f) => f.startsWith("components/")], ["lib/", (f) => f.startsWith("lib/")], ["scripts/", (f) => f.startsWith("scripts/")]];
let md = `<!-- kicker: Retentia · Engineering Documentation -->
<!-- footer: Retentia Source Code Listing -->
<!-- description: Retentia source code listing, companion to the Technical Blueprint -->

# Retentia Source Code Listing

> **Companion to:** *Retentia Technical Blueprint* (Part 4 explains the structure)
> **Snapshot:** working tree of 17 December 2026 (git \`283833a\` plus the profile-photo route that \`.gitignore\` currently excludes) · ${files.length} files · ${total.toLocaleString("en-US")} lines
> **Not included:** tests (\`tests/security\`), demo/video scripts, generated files, dependencies. Password-like literals are shown as \`[redacted]\`.

## Contents

| File | Lines |
|---|---|
${parts.map((p) => `| \`${p.f}\` | ${p.n} |`).join("\n")}

`;
groups.forEach(([title, test], i) => {
  md += `\n## Part ${i + 1}: ${title}\n\n` + parts.filter((p) => test(p.f)).map((p) => p.body).join("\n");
});
fs.writeFileSync(path.join(APP, "docs", "Retentia-Source-Code-Listing.md"), md);
console.log(`${files.length} files, ${total} lines`);
