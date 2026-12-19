// One run of the Вінниця comparison on this PC (svitlo.live refuses the Worker). Stores into
// data/vinnytsia/compare.sqlite and appends the result line to compare.log. Scheduled by schedule.ps1.
// node scripts/vinnytsia-compare/run.ts
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { runVinnytsiaCompare } from "../../apps/worker/src/vinnytsia/compare-job.ts";
import { sqliteD1 } from "./sqlite-d1.ts";

const root = new URL("../../", import.meta.url);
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
  process.exitCode = 1;
} finally {
  sqlite.close();
}
