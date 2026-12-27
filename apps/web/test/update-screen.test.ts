import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { createUpdateScreen, UPDATE_STEPS, type UpdateStep } from "../src/state/update-screen.ts";

function start(from: UpdateStep | null) {
  const log: (string | number)[] = [];
  const screen = createUpdateScreen({
    open: () => log.push("open"), percent: (value) => log.push(value),
    close: (done) => log.push(done ? "done" : "cancelled"),
  }, from);
  return { log, screen };
}

describe("update screen", () => {
  it("goes through the steps before and after the reload", () => {
    const before = start(null);
    before.screen.start();
    before.screen.reach("takenOver");
    expect(before.log).toEqual(["open", 0, 15]);
    const after = start("opened");
    for (const step of ["running", "mapReady", "zonesRead", "drawn"] as const) after.screen.reach(step);
    expect(after.log).toEqual([40, 60, 90, 100, "done"]);
    expect(after.screen.active()).toBe(false);
  });

  it("does nothing at an ordinary start", () => {
    const { log, screen } = start(null);
    screen.reach("running");
    screen.download(5, 10);
    screen.reach("drawn");
    screen.cancel();
    expect(log).toEqual([]);
  });

  it("follows a download and never goes back", () => {
    const { log, screen } = start("opened");
    screen.download(5, 10);
    screen.reach("mapReady");
    screen.download(2, 10);
    screen.download(20, 10);
    screen.download(1, 0);
    expect(log).toEqual([75, 90]);
  });

  it("closes once, and can start again after a version that did not take over", () => {
    const { log, screen } = start(null);
    screen.start();
    screen.cancel();
    screen.cancel();
    screen.start();
    expect(log).toEqual(["open", 0, "cancelled", "open", 0]);
  });
});

it("a still newer version does not close the screen of the running update", () => {
  const { log, screen } = start("opened");
  screen.cancel();
  screen.reach("drawn");
  expect(log).toEqual([100, "done"]);
});

describe("the page's own script", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const code = /<script id="update-guard">([\s\S]*?)<\/script>/.exec(html)![1]!;

  function open(kept: string | null) {
    vi.useFakeTimers();
    const screen = { hidden: true };
    const store = new Map(kept === null ? [] : [["svitlomap.updating", kept]]);
    const sessionStorage = {
      getItem: (key: string) => store.get(key) ?? null, removeItem: (key: string) => store.delete(key),
    };
    new Function("document", "sessionStorage", "setTimeout", code)(
      { getElementById: () => screen }, sessionStorage, setTimeout);
    return { screen, store };
  }

  it("shows the screen after a fresh tap, for 15 s at most", () => {
    const { screen, store } = open(String(Date.now() - 1000));
    expect(screen.hidden).toBe(false);
    vi.advanceTimersByTime(15_000);
    expect(screen.hidden).toBe(true);
    expect(store.size).toBe(0);
    vi.useRealTimers();
  });

  it("leaves the screen of a new tap alone", () => {
    const { screen, store } = open(String(Date.now() - 1000));
    store.set("svitlomap.updating", String(Date.now()));
    vi.advanceTimersByTime(15_000);
    expect(screen.hidden).toBe(false);
    vi.useRealTimers();
  });

  it("stays away at an ordinary start, and with an old, future or damaged mark", () => {
    for (const kept of [null, String(Date.now() - 31_000), String(Date.now() + 60_000), "x"]) {
      expect(open(kept).screen.hidden).toBe(true);
      vi.useRealTimers();
    }
  });

  it("starts at the percent the app goes on from", () => {
    expect(html).toContain(`<span data-percent>${UPDATE_STEPS.opened}%</span>`);
  });
});
