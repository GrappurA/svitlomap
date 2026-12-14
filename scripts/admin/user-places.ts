// Lists and deletes places added by users, through wrangler (its config is in apps/worker).
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type Command, deleteSql, findSql, listSql, parseCommand, USAGE } from "./user-places-sql.ts";

const WORKER = fileURLToPath(new URL("../../apps/worker", import.meta.url));
const wranglerPackage = createRequire(import.meta.url).resolve("wrangler/package.json");
const WRANGLER = join(dirname(wranglerPackage), "bin", "wrangler.js");

/** Runs SQL and returns the rows of its first statement. No shell, so nothing is re-parsed. */
function query(sql: string, remote: boolean): Record<string, unknown>[] {
  const run = spawnSync(process.execPath, [
    WRANGLER, "d1", "execute", "svitlomap", remote ? "--remote" : "--local", "--json",
    "--command", sql,
  ], { cwd: WORKER, encoding: "utf8" });
  if (run.status !== 0) throw new Error(run.stderr || run.stdout || "wrangler failed");
  return JSON.parse(run.stdout)[0]?.results ?? [];
}

function main(command: Command): void {
  const where = command.remote ? "REMOTE" : "local";
  if (command.action === "list") {
    const rows = query(listSql(command.limit), command.remote);
    console.log(`${rows.length} added place(s), newest first (${where} database)`);
    for (const row of rows) {
      console.log(`${row.id}  ${row.created_at}  ${row.category}  ${row.lat},${row.lon}  ${row.name}`);
    }
    return;
  }
  const [place] = query(findSql(command.id), command.remote);
  if (!place) {
    console.error(`No added place ${command.id} in the ${where} database.`);
    process.exitCode = 1;
    return;
  }
  query(deleteSql(command.id), command.remote);
  console.log(`Deleted «${place.name}» (${command.id}) and its reports (${where} database).`);
}

const command = parseCommand(process.argv.slice(2));
if (command) main(command);
else {
  console.error(USAGE);
  process.exitCode = 1;
}
