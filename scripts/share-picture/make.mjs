// Draws the link preview picture, apps/web/public/share.png (1200 x 630): central Lviv from our
// own building data, the app's name and what it does. The colours are an example, not a schedule.
// Needs data/out and Microsoft Edge or Chrome: node scripts/share-picture/make.mjs
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { capture } from "./capture.mjs";
import { HEIGHT, mapPaths, WIDTH } from "./map-paths.mjs";
import { page } from "./page.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const BROWSERS = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
];

const browser = BROWSERS.find((path) => path && existsSync(path));
if (!browser) throw new Error("No Edge or Chrome found; set BROWSER_PATH");

const buildings = JSON.parse(readFileSync(join(root, "data/out/buildings.geojson"), "utf8"));
const font = (name) =>
  pathToFileURL(join(root, `node_modules/@fontsource/onest/files/onest-${name}-normal.woff2`)).href;
const icon = readFileSync(join(root, "apps/web/public/icons/icon.svg"), "utf8");

const work = mkdtempSync(join(tmpdir(), "share-picture-"));
const out = join(root, "apps/web/public/share.png");
try {
  const html = join(work, "share.html");
  writeFileSync(html, page({ paths: mapPaths(buildings.features), icon, font }));
  writeFileSync(out, await capture({
    browser, profile: join(work, "profile"), url: pathToFileURL(html).href,
    width: WIDTH, height: HEIGHT,
  }));
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
console.log(`share.png: ${Math.round(readFileSync(out).byteLength / 1024)} KB`);
