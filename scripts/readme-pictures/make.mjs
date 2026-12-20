// Takes the README's phone pictures, docs/pictures/*.webp, from the live site with a made-up
// schedule. Needs Microsoft Edge or Chrome: node scripts/readme-pictures/make.mjs [site address]
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { openPhone } from "./phone.mjs";

const BROWSERS = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
];
const browser = BROWSERS.find((path) => path && existsSync(path));
if (!browser) throw new Error("No Edge or Chrome found; set BROWSER_PATH");

const out = fileURLToPath(new URL("../../docs/pictures/", import.meta.url));
mkdirSync(out, { recursive: true });
const work = mkdtempSync(join(tmpdir(), "readme-pictures-"));
const url = process.argv[2] ?? "https://svitlomap.online/";
const phone = await openPhone({ browser, profile: join(work, "profile"), url });

async function save(name) {
  const picture = await phone.picture();
  writeFileSync(join(out, `${name}.webp`), picture);
  console.log(`${name}.webp: ${Math.round(picture.byteLength / 1024)} KB`);
}

try {
  await phone.start();
  await phone.tap("Де я");
  await save("map");

  await phone.tap("Де зарядитись");
  await phone.seen(".place-list li");
  await save("charge");
  await phone.tap("Закрити");

  // The Arsenal museum: a public building.
  await phone.tap("🔍 Вулиця, будинок");
  await phone.type("input[type=search]", "Підвальна");
  await phone.tap("вулиця Підвальна");
  await phone.type(".search-house-row input", "5");
  await phone.tap("Знайти");
  await phone.seen(".search-result");
  await save("address");
} finally {
  await phone.close();
  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
