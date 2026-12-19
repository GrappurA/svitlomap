// Turns the imported files (data/out) into the city sets the app loads. Fails if an import has
// not been run. One set today: lviv (Lviv with Оброшине).
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { writeCitySet } from "./city-set.mjs";
import { splitBuildings } from "./split-buildings.mjs";

const from = fileURLToPath(new URL("../../../data/out/", import.meta.url));
const to = fileURLToPath(new URL("../public/data/", import.meta.url));

// Files of the old layout (public/data/*.geojson and *.json, before city sets) are removed.
for (const entry of readdirSync(to, { withFileTypes: true }).filter((e) => e.isFile())) {
  rmSync(to + entry.name);
}

const read = (name) => readFileSync(from + name);
const { listed, unlisted } = splitBuildings(JSON.parse(read("buildings.geojson").toString("utf8")));
const json = (value) => Buffer.from(JSON.stringify(value));

const manifest = writeCitySet(to, "lviv", [
  ["zones", "geojson", read("zones.geojson")],
  ["places", "json", read("places.json")],
  ["buildings", "geojson", json(listed)],
  ["streets", "json", read("streets.json")],
  ["unlisted", "geojson", json(unlisted)],
]);
console.log(`buildings: ${listed.features.length} with a subqueue, ${unlisted.features.length} without`);
for (const [key, { name, size, packed }] of Object.entries(manifest.files)) {
  console.log(`${key}: ${name} ${Math.round(size / 1024)} KB, Brotli ${Math.round(packed / 1024)} KB`);
}
