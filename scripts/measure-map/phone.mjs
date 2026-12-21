// A phone-sized page in headless Edge or Chrome with a slowed-down processor. Unlike the one for
// the README pictures it lets the service worker work, since saved files are what is measured.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { connect, debugAddress } from "../share-picture/capture.mjs";
import { probe } from "./probe.mjs";

const BROWSERS = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
];
const VINNYTSIA = { latitude: 49.2331, longitude: 28.4682, accuracy: 10 };
const START = {
  "svitlomap.install-hidden": "1",
  "svitlomap.city-choice": JSON.stringify({ city: "lviv", by: "hand", locationOk: true }),
};

export async function openPhone(url, cpu) {
  const browser = BROWSERS.find((path) => path && existsSync(path));
  if (!browser) throw new Error("No Edge or Chrome found; set BROWSER_PATH");
  const profile = mkdtempSync(join(tmpdir(), "measure-map-"));
  const child = spawn(browser, [
    "--headless=new", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "about:blank",
  ], { stdio: "ignore" });
  const closed = new Promise((done) => child.once("exit", done));
  const end = async () => {
    child.kill();
    await Promise.race([closed, sleep(5000)]);
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  };
  try {
    const call = await connect(await debugAddress(profile));
    const run = async (expression) => {
      const { result, exceptionDetails } = await call("Runtime.evaluate",
        { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? expression);
      return result.value;
    };
    const until = async (expression, seconds = 90) => {
      for (const stop = Date.now() + seconds * 1000; Date.now() < stop; await sleep(50)) {
        if (await run(expression)) return;
      }
      throw new Error(`Never true: ${expression}`);
    };
    await call("Page.enable");
    await call("Browser.grantPermissions",
      { origin: new URL(url).origin, permissions: ["geolocation"] });
    await call("Emulation.setGeolocationOverride", VINNYTSIA);
    await call("Emulation.setDeviceMetricsOverride",
      { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
    // This PC may have animations off; the flights are what is measured.
    await call("Emulation.setEmulatedMedia",
      { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await call("Page.addScriptToEvaluateOnNewDocument", {
      source: `for (const [key, value] of ${JSON.stringify(Object.entries(START))}) localStorage.setItem(key, value);
        (${probe})();`,
    });
    await call("Emulation.setCPUThrottlingRate", { rate: cpu });
    return {
      run, until,
      async open() {
        await run("window.leaving = true");
        await call("Page.navigate", { url });
        await until("!window.leaving && Boolean(window.probe)");
      },
      async close() {
        call("Browser.close").catch(() => {});
        await Promise.race([closed, sleep(5000)]);
        await end();
      },
    };
  } catch (cause) {
    await end();
    throw cause;
  }
}
