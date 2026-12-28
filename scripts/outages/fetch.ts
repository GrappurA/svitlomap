// Reads the outages by address of Вінниця and Полтава and sends them to the app. Runs on any machine with Node 24:
//   npm run outages              once
//   npm run outages -- --check   only reads the lists and counts them; needs no key
//   npm run outages -- --loop    every 10 minutes, until closed or refused by every company
// Needs scripts/outages/.env (gitignored): OUTAGES_KEY=..., and optionally OUTAGES_APP=http://127.0.0.1:8797
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { kyivDate } from "@svitlomap/shared";
import { RefusedError } from "../../apps/worker/src/voe/client.ts";
import { runOnce, type SourceCity, SOURCES } from "./run-once.ts";

const EVERY_MS = 10 * 60_000;

const file = fileURLToPath(new URL(".env", import.meta.url));
if (existsSync(file)) process.loadEnvFile(file);
const key = process.env.OUTAGES_KEY;
const app = process.env.OUTAGES_APP ?? "https://svitlomap.online";
const loop = process.argv.includes("--loop");
const check = process.argv.includes("--check");

const say = (text: string) => console.log(`${new Date().toLocaleTimeString("uk")} ${text}`);

/** false: the company refuses this machine, so there is no point in asking it again. */
async function round(city: SourceCity): Promise<boolean> {
  try {
    const now = new Date();
    if (check) say(`${city}: ${(await SOURCES[city](fetch as never, kyivDate(now))).length} rows`);
    else say(`${city}: ${await runOnce({ city, app, key: key!, now, fetcher: fetch })}`);
  } catch (cause) {
    const reason = `${city}: ${cause instanceof Error ? cause.message : "error"}`;
    say(`failed: ${reason}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::error::${reason}`); // shown on the run's page
    process.exitCode = 1;
    if (cause instanceof RefusedError) return false;
  }
  return true;
}

if (!key && !check) {
  console.error(`OUTAGES_KEY is not set (${file})`);
  process.exitCode = 1;
} else {
  let cities = Object.keys(SOURCES) as SourceCity[];
  while (cities.length) {
    const answering: SourceCity[] = [];
    for (const city of cities) if (await round(city)) answering.push(city);
    cities = answering;
    if (!loop || !cities.length) break;
    process.exitCode = 0;
    await new Promise((done) => setTimeout(done, EVERY_MS));
  }
}
