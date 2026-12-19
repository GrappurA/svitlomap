// Turns the imported files (data/out) into the city sets the app loads. Fails if an import has
// not been run. Sets: lviv (Lviv with Оброшине) and vinnytsia (Вінниця with Стрижавка) once imported.
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeCitySet } from "./city-set.mjs";
import { splitBuildings } from "./split-buildings.mjs";

const from = fileURLToPath(new URL("../../../data/out/", import.meta.url));
const to = fileURLToPath(new URL("../public/data/", import.meta.url));

// Files of the old layout (public/data/*.geojson and *.json, before city sets) are removed.
for (const entry of readdirSync(to, { withFileTypes: true }).filter((e) => e.isFile())) {
  rmSync(to + entry.name);
}

const json = (value) => Buffer.from(JSON.stringify(value));

/** One city's set from `<from><folder>`. */
function build(city, folder) {
  const read = (name) => readFileSync(join(folder, name));
  const { listed, unlisted } = splitBuildings(JSON.parse(read("buildings.geojson").toString("utf8")));
  const manifest = writeCitySet(to, city, [
    ["zones", "geojson", read("zones.geojson")],
    ["places", "json", read("places.json")],
    ["buildings", "geojson", json(listed)],
    ["streets", "json", read("streets.json")],
    ["unlisted", "geojson", json(unlisted)],
  ]);
  console.log(`${city} buildings: ${listed.features.length} with a subqueue, ${unlisted.features.length} without`);
  for (const [key, { name, size, packed }] of Object.entries(manifest.files)) {
    console.log(`  ${key}: ${name} ${Math.round(size / 1024)} KB, Brotli ${Math.round(packed / 1024)} KB`);
  }
}

// Lviv's files sit in data/out itself (before several cities); the others in data/out/<city>/.
build("lviv", from);
for (const city of ["vinnytsia"]) {
  const folder = join(from, city);
  if (existsSync(join(folder, "buildings.geojson"))) build(city, folder);
  else console.warn(`${city}: no import in data/out/${city}/, its set is left out`);
}
