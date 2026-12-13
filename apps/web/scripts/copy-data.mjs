// Copies the imported static files into the web app. Fails if an import has not been run.
import { copyFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const from = fileURLToPath(new URL("../../../data/out/", import.meta.url));
const to = fileURLToPath(new URL("../public/data/", import.meta.url));
mkdirSync(to, { recursive: true });
for (const name of ["buildings.geojson", "places.json", "streets.json", "zones.geojson"]) {
  copyFileSync(from + name, to + name);
}
