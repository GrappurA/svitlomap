// Runs SQL on the app's D1 database through wrangler (its config is in apps/worker).
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WORKER = fileURLToPath(new URL("../../apps/worker", import.meta.url));
const wranglerPackage = createRequire(import.meta.url).resolve("wrangler/package.json");
const WRANGLER = join(dirname(wranglerPackage), "bin", "wrangler.js");

/** Returns the rows of the first statement. No shell, so nothing is re-parsed. */
export function query(sql: string, remote: boolean): Record<string, unknown>[] {
  const run = spawnSync(process.execPath, [
    WRANGLER, "d1", "execute", "svitlomap", remote ? "--remote" : "--local", "--json",
    "--command", sql,
  ], { cwd: WORKER, encoding: "utf8" });
  if (run.status !== 0) throw new Error(run.stderr || run.stdout || "wrangler failed");
  return JSON.parse(run.stdout)[0]?.results ?? [];
}
