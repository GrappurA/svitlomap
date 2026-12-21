// How soon the map is coloured and how smoothly it flies, for one or more builds of the app, on a
// slow link and a slow processor (docs/map-speed-plan.md). Builds take turns, so a busy moment of
// the computer hits them alike. Nothing else should run meanwhile. Needs Microsoft Edge or Chrome:
//   node scripts/measure-map/measure.mjs [--runs 5] [--cpu 4] [build folder ...]
import { fileURLToPath } from "node:url";
import { basename, resolve } from "node:path";
import { parseArgs } from "node:util";
import { runCases } from "./cases.mjs";
import { serve } from "./server.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { runs: { type: "string", default: "5" }, cpu: { type: "string", default: "4" } },
});
const folders = positionals.length
  ? positionals.map((path) => resolve(path)) : [fileURLToPath(new URL("../../apps/web/dist", import.meta.url))];
const results = new Map(folders.map((folder) => [folder, []]));

for (let run = 1; run <= Number(values.runs); run++) {
  for (const folder of run % 2 ? folders : [...folders].reverse()) {
    const server = await serve(folder);
    try {
      const result = await runCases(server, Number(values.cpu));
      results.get(folder).push(result);
      console.log(`run ${run} ${basename(folder)}`, JSON.stringify(result));
    } finally {
      server.close();
    }
  }
}

/** Median and range; runs where it never came are counted apart. */
function summary(numbers) {
  const there = numbers.filter((n) => n !== null).sort((a, b) => a - b);
  if (!there.length) return "never";
  const missing = numbers.length - there.length;
  const text = `${there[there.length >> 1]} (${there[0]}-${there.at(-1)})`;
  return missing ? `${text}, never in ${missing}` : text;
}

const keys = Object.keys([...results.values()][0][0]);
console.table(Object.fromEntries(keys.map((key) => [key, Object.fromEntries(
  [...results].map(([folder, runs]) => [basename(folder), summary(runs.map((run) => run[key]))]))])));
