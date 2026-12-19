// One run of the Вінниця comparison (svitlo.live refuses the Worker, so it runs elsewhere).
//   node scripts/vinnytsia-compare/run.ts          local: data/vinnytsia/compare.sqlite + compare.log
//   node scripts/vinnytsia-compare/run.ts --d1     live D1 over its HTTP API (GitHub Actions), prints only
// --d1 needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID; COMPARE_UNTIL (YYYY-MM-DD) ends the job.
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { runVinnytsiaCompare } from "../../apps/worker/src/vinnytsia/compare-job.ts";
import { readD1Env, readDatabaseId } from "./d1-config.ts";
import { comparisonOver } from "./end-date.ts";
import { httpD1 } from "./http-d1.ts";
import { sqliteD1 } from "./sqlite-d1.ts";

const root = new URL("../../", import.meta.url);

async function runRemote(): Promise<void> {
  const { token, accountId } = readD1Env(process.env);
  const databaseId = readDatabaseId(readFileSync(new URL("apps/worker/wrangler.toml", root), "utf8"));
  await runVinnytsiaCompare(httpD1({ accountId, databaseId, token }), fetch, new Date());
}

async function runLocal(): Promise<void> {
  const dir = new URL("data/vinnytsia/", root);
  mkdirSync(dir, { recursive: true });
  const log = (line: string) =>
    appendFileSync(new URL("compare.log", dir), `${new Date().toISOString()} ${line}\n`);
  const sqlite = new DatabaseSync(fileURLToPath(new URL("compare.sqlite", dir)));
  try {
    sqlite.exec(readFileSync(new URL("apps/worker/migrations/0002_vinnytsia_compare.sql", root), "utf8"));
    const print = console.log;
    console.log = (line: string) => { log(line); print(line); };
    await runVinnytsiaCompare(sqliteD1(sqlite), fetch, new Date());
  } catch (cause) {
    log(`run failed: ${(cause as Error).message}`);
    throw cause;
  } finally {
    sqlite.close();
  }
}

const remote = process.argv.includes("--d1");
try {
  if (comparisonOver(process.env.COMPARE_UNTIL, new Date())) {
    console.log("comparison period over");
  } else {
    await (remote ? runRemote() : runLocal());
  }
} catch (cause) {
  console.error(`run failed: ${(cause as Error).message}`);
  process.exitCode = 1;
}
