// One command for the whole pack:
//   node run-all.mjs            -> phases 1-4, 6 (security fix proofs), 7 (observation fixes), 8 (renewal countdown)
//                                  and 9-13 (recommendations, categories, alerts, score drops, their migration), about 4-5 minutes
//   node run-all.mjs 1 2        -> only those phases
//   node run-all.mjs scale      -> phase 5 load test (about 4 minutes, separate database)
// Uses the existing production build in ../retentia/.next and a throw-away database in %TEMP%.
import fs from "node:fs";
import path from "node:path";
import { freshDbPath, startServer, HERE, PW } from "./lib.mjs";
import { seed } from "./seed-two-companies.mjs";

const args = process.argv.slice(2);
if (args.includes("scale")) {
  await import("./phase5-scale.mjs");
} else {
  const want = args.length ? args.map(Number) : [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13];
  const dbPath = freshDbPath("isolation");
  const port = Number(process.env.TEST_PORT || 3410);
  const srv = await startServer(dbPath, port, { SUPERADMIN_PASSWORD: PW, RETENTIA_RETENTION_INTERVAL_MS: "10000" });
  let failed = 0;
  try {
    console.log(`Scratch server ${srv.base}, database ${dbPath}\nSeeding Brightwave Analytics and Ironclad Logistics through the app's own actions...`);
    const S = await seed(srv.base, dbPath);
    fs.mkdirSync(path.join(HERE, "results"), { recursive: true });
    fs.writeFileSync(path.join(HERE, "results", "seed.json"), JSON.stringify(S, null, 1));
    const phases = {
      1: async () => (await import("./phase1-isolation.mjs")).phase1(srv.base, dbPath, S),
      2: async () => (await import("./phase2-roles.mjs")).phase2(srv.base, dbPath, S),
      3: async () => (await import("./phase3-auth-input.mjs")).phase3(srv.base, dbPath, S),
      4: async () => (await import("./phase4-accuracy.mjs")).phase4(srv.base, dbPath, S),
      6: async () => (await import("./phase6-fixes.mjs")).phase6(srv.base, dbPath, S),
      7: async () => (await import("./phase7-observations.mjs")).phase7(srv.base, dbPath, S),
      8: async () => (await import("./phase8-renewal-countdown.mjs")).phase8(srv.base, dbPath, S),
      9: async () => (await import("./phase9-recommendations.mjs")).phase9(srv.base, dbPath, S),
      10: async () => (await import("./phase10-categories.mjs")).phase10(srv.base, dbPath, S),
      11: async () => (await import("./phase11-alerts.mjs")).phase11(srv.base, dbPath, S),
      12: async () => (await import("./phase12-score-drop.mjs")).phase12(srv.base, dbPath, S),
      13: async () => (await import("./phase13-migration.mjs")).phase13(),
    };
    for (const p of want) failed += await phases[p]();
  } finally {
    fs.writeFileSync(path.join(HERE, "results", "server.log"), srv.log());
    await srv.stop();
  }
  console.log(failed ? `${failed} check(s) FAILED: see results/*.json` : "All checks passed");
  process.exitCode = failed ? 1 : 0;
}
