import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshWhileShown } from "../src/state/refresh-while-shown.ts";

const MINUTE = 60_000;
let page: EventTarget & { visibilityState: string };
let win: EventTarget;

const show = (state: "visible" | "hidden") => {
  page.visibilityState = state;
  page.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  vi.useFakeTimers();
  page = Object.assign(new EventTarget(), { visibilityState: "visible" });
  win = new EventTarget();
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", win);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("refreshWhileShown", () => {
  it("loads at once and then at its pace", () => {
    const load = vi.fn();
    refreshWhileShown(load, MINUTE);
    expect(load).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(3 * MINUTE);
    expect(load).toHaveBeenCalledTimes(4);
  });

  it("asks nothing while hidden, once when shown, then at its pace", () => {
    const load = vi.fn();
    refreshWhileShown(load, MINUTE);
    show("hidden");
    load.mockClear();
    vi.advanceTimersByTime(60 * MINUTE);
    win.dispatchEvent(new Event("online"));
    expect(load).not.toHaveBeenCalled();
    show("visible");
    expect(load).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(MINUTE);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("loads once when opened hidden, then waits", () => {
    page.visibilityState = "hidden";
    const load = vi.fn();
    refreshWhileShown(load, MINUTE);
    vi.advanceTimersByTime(5 * MINUTE);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("loads when the connection returns", () => {
    const load = vi.fn();
    refreshWhileShown(load, MINUTE);
    win.dispatchEvent(new Event("online"));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("stops for good", () => {
    const load = vi.fn();
    refreshWhileShown(load, MINUTE)();
    load.mockClear();
    vi.advanceTimersByTime(5 * MINUTE);
    show("hidden");
    show("visible");
    win.dispatchEvent(new Event("online"));
    expect(load).not.toHaveBeenCalled();
  });
});
