import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAppUpdate, UPDATE_TIMEOUT_MS } from "../src/state/app-update.ts";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe("app update", () => {
  it("does nothing until a new version is ready", () => {
    const update = createAppUpdate();
    update.update();
    expect(update.getState()).toBe("none");
  });

  it("tells listeners once when a version is ready", () => {
    const update = createAppUpdate();
    const listener = vi.fn();
    const stop = update.subscribe(listener);
    update.ready(() => {});
    update.ready(() => {});
    expect(update.getState()).toBe("ready");
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    update.update();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("switches over once for repeated taps", () => {
    const update = createAppUpdate();
    const apply = vi.fn();
    update.ready(apply);
    update.update();
    update.update();
    expect(update.getState()).toBe("updating");
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it("can be tapped again when nothing happened", () => {
    const update = createAppUpdate();
    const apply = vi.fn();
    update.ready(apply);
    update.update();
    vi.advanceTimersByTime(UPDATE_TIMEOUT_MS - 1);
    expect(update.getState()).toBe("updating");
    vi.advanceTimersByTime(1);
    expect(update.getState()).toBe("ready");
    update.update();
    expect(apply).toHaveBeenCalledTimes(2);
  });

  it("stays updating when another version arrives meanwhile", () => {
    const update = createAppUpdate();
    update.ready(() => {});
    update.update();
    update.ready(() => {});
    expect(update.getState()).toBe("updating");
  });
});
