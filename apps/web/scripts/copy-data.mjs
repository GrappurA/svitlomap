// Copies the imported static files into the web app. Fails if an import has not been run.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { splitBuildings } from "./split-buildings.mjs";

const from = fileURLToPath(new URL("../../../data/out/", import.meta.url));
const to = fileURLToPath(new URL("../public/data/", import.meta.url));
mkdirSync(to, { recursive: true });
for (const name of ["places.json", "streets.json", "zones.geojson"]) {
  copyFileSync(from + name, to + name);
}

const { listed, unlisted } = splitBuildings(JSON.parse(readFileSync(from + "buildings.geojson", "utf8")));
writeFileSync(to + "buildings.geojson", JSON.stringify(listed));
writeFileSync(to + "buildings-unlisted.geojson", JSON.stringify(unlisted));
console.log(`buildings: ${listed.features.length} with a subqueue, ${unlisted.features.length} without`);
