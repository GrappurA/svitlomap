// A phone-sized page in headless Edge or Chrome, driven over the DevTools protocol.
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { connect, debugAddress } from "../share-picture/capture.mjs";
import { exampleSchedule, NO_REPORTS } from "./example-data.mjs";

const SIZE = { width: 375, height: 812 };
const POSITION = { latitude: 49.84185, longitude: 24.03155, accuracy: 10 }; // Площа Ринок

// Runs in the page before the app: the two live answers are replaced, and nothing can be sent.
const replaceAnswers = (schedule, reports) => {
  localStorage.setItem("svitlomap.install-hidden", "1");
  const real = window.fetch;
  const answer = (body, status = 200) => new Response(JSON.stringify(body),
    { status, headers: { "content-type": "application/json" } });
  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    if (method !== "GET") return answer({ error: "blocked" }, 503);
    if (url.pathname === "/api/schedule") return answer(schedule);
    if (url.pathname === "/api/reports") return answer(reports);
    return real(input, init);
  };
};

export async function openPhone({ browser, profile, url }) {
  const child = spawn(browser, [
    "--headless=new", "--no-first-run", "--enable-unsafe-swiftshader",
    "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
  ], { stdio: "ignore" });
  const closed = new Promise((done) => child.once("exit", done));
  const call = await connect(await debugAddress(profile)).catch((error) => {
    child.kill();
    throw error;
  });

  const run = async (expression) => {
    const { result, exceptionDetails } = await call("Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? expression);
    return result.value;
  };
  const until = async (expression) => {
    for (let i = 0; i < 300; i++) {
      if (await run(expression)) return;
      await sleep(100);
    }
    throw new Error(`Never true: ${expression}`);
  };
  const shot = async (format, quality) =>
    (await call("Page.captureScreenshot", { format, quality })).data;

  return {
    async start() {
      await call("Page.enable");
      await call("Network.enable");
      await call("Network.setBypassServiceWorker", { bypass: true });
      await call("Browser.grantPermissions",
        { origin: new URL(url).origin, permissions: ["geolocation"] });
      await call("Emulation.setGeolocationOverride", POSITION);
      await call("Emulation.setDeviceMetricsOverride", { ...SIZE, deviceScaleFactor: 2, mobile: true });
      await call("Page.addScriptToEvaluateOnNewDocument", {
        source: `(${replaceAnswers})(${JSON.stringify(exampleSchedule())}, ${JSON.stringify(NO_REPORTS)})`,
      });
      await call("Page.navigate", { url });
    },
    /** Waits for a button by its text or label, then taps it. */
    async tap(text) {
      const find = `[...document.querySelectorAll("button")].find((b) => !b.disabled
        && (b.textContent.trim() === ${JSON.stringify(text)} || b.ariaLabel === ${JSON.stringify(text)}))`;
      await until(`Boolean(${find})`);
      await run(`${find}.click()`);
    },
    async type(selector, text) {
      await until(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
      await run(`document.querySelector(${JSON.stringify(selector)}).focus()`);
      await call("Input.insertText", { text });
    },
    seen: (selector) => until(`Boolean(document.querySelector(${JSON.stringify(selector)}))`),
    /** The picture once the screen has stayed the same for about three seconds. */
    async picture() {
      let last = "";
      for (let same = 0, i = 0; same < 6; i++) {
        if (i > 180) throw new Error("The screen never settled");
        await sleep(500);
        const next = await shot("png");
        same = next === last ? same + 1 : 0;
        last = next;
      }
      return Buffer.from(await shot("webp", 80), "base64");
    },
    async close() {
      call("Browser.close").catch(() => {});
      await Promise.race([closed, sleep(5000)]);
      child.kill();
    },
  };
}
