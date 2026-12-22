// Makes the picture shown under the map while it flies between cities: the app's background
// without labels, over every city from Івано-Франківськ and Львів to Полтава. Run again when a city
// outside flight-picture.json is added (after widening it). Needs Microsoft Edge or Chrome: node scripts/flight-picture/make.mjs
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { connect, debugAddress } from "../share-picture/capture.mjs";

// The flight's highest point is 9 (the map's minZoom). The picture must stay under 4096 px wide, the
// largest texture many phones take: at 7.75 the bounds are about 3900 px.
const ZOOM = 7.75;
const QUALITY = 0.6;
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty"; // as in map-setup.ts
const BROWSERS = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
];
const browser = BROWSERS.find((path) => path && existsSync(path));
if (!browser) throw new Error("No Edge or Chrome found; set BROWSER_PATH");

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const mapFolder = here("../../apps/web/src/features/map/");
const bounds = JSON.parse(readFileSync(join(mapFolder, "flight-picture.json"), "utf8"));
const TYPES = { ".html": "text/html", ".css": "text/css", ".mjs": "text/javascript" };

const server = createServer((request, response) => {
  const name = basename(new URL(request.url, "http://localhost").pathname);
  if (name === "job.json") {
    response.setHeader("content-type", "application/json");
    return response.end(JSON.stringify({ bounds, zoom: ZOOM, styleUrl: STYLE_URL }));
  }
  const path = name === "" ? here("page.html") : here(`../../node_modules/maplibre-gl/dist/${name}`);
  if (!existsSync(path)) return response.writeHead(404).end();
  response.setHeader("content-type", TYPES[extname(path)] ?? "application/octet-stream");
  response.end(readFileSync(path));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const profile = mkdtempSync(join(tmpdir(), "flight-picture-"));
const child = spawn(browser, [
  "--headless=new", "--no-first-run", "--enable-unsafe-swiftshader",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
], { stdio: "ignore" });
const closed = new Promise((done) => child.once("exit", done));
try {
  const call = await connect(await debugAddress(profile));
  const run = async (expression) =>
    (await call("Runtime.evaluate", { expression, returnByValue: true })).result.value;
  await call("Page.enable");
  await call("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
  for (let i = 0; !(await run("Boolean(window.ready)")); i++) {
    if (i > 600) throw new Error(`The map was never drawn: ${await run("window.failed")}`);
    await sleep(100);
  }
  const failed = await run("window.failed");
  if (failed) throw new Error(`Part of the map did not load: ${failed}`);
  const picture = Buffer.from(await run(`window.picture(${QUALITY})`), "base64");
  writeFileSync(join(mapFolder, "flight-picture.webp"), picture);
  console.log(`flight-picture.webp: ${Math.round(picture.byteLength / 1024)} KB`,
    JSON.stringify(await run("window.ready")));
  await Promise.race([call("Browser.close").catch(() => {}), closed]);
} finally {
  await Promise.race([closed, sleep(5000)]);
  child.kill();
  server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
