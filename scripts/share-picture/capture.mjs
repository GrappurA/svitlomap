// A page as a PNG of an exact size. The browser's own --screenshot flag leaves out the window's
// borders, so this asks over the DevTools protocol instead.
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

export async function debugAddress(profile) {
  const file = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100; i++) {
    let port = false;
    try {
      port = existsSync(file) && readFileSync(file, "utf8").split("\n")[0];
    } catch {
      // The browser may hold the file for a moment (EBUSY): try again.
    }
    if (port) return `http://127.0.0.1:${port}`;
    await sleep(100);
  }
  throw new Error("The browser did not start");
}

export async function connect(address) {
  const tabs = await (await fetch(`${address}/json/list`)).json();
  const socket = new WebSocket(tabs.find((tab) => tab.type === "page").webSocketDebuggerUrl);
  await new Promise((done, fail) => Object.assign(socket, { onopen: done, onerror: fail }));
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    if (!waiting.has(id)) return;
    const { done, fail } = waiting.get(id);
    waiting.delete(id);
    if (error) fail(new Error(error.message));
    else done(result);
  };
  let last = 0;
  return (method, params = {}) => new Promise((done, fail) => {
    waiting.set(++last, { done, fail });
    socket.send(JSON.stringify({ id: last, method, params }));
  });
}

export async function capture({ browser, profile, url, width, height }) {
  const child = spawn(browser, [
    "--headless=new", "--no-first-run", "--allow-file-access-from-files",
    "--remote-debugging-port=0", `--user-data-dir=${profile}`, url,
  ], { stdio: "ignore" });
  const closed = new Promise((done) => child.once("exit", done));
  try {
    const call = await connect(await debugAddress(profile));
    await call("Emulation.setDeviceMetricsOverride",
      { width, height, deviceScaleFactor: 1, mobile: false });
    await call("Runtime.evaluate", {
      awaitPromise: true,
      expression: `new Promise((r) => document.readyState === "complete" ? r() : addEventListener("load", r))
        .then(() => document.fonts.ready).then(() => true)`,
    });
    const { data } = await call("Page.captureScreenshot",
      { format: "png", clip: { x: 0, y: 0, width, height, scale: 1 } });
    call("Browser.close").catch(() => {});
    await Promise.race([closed, sleep(5000)]);
    return Buffer.from(data, "base64");
  } finally {
    child.kill();
  }
}
