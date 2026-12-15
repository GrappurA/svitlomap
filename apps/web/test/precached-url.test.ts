import { afterEach, describe, expect, it, vi } from "vitest";
import { precachedUrl } from "../src/features/map/precached-url.ts";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("precachedUrl", () => {
  it("waits for the service worker once, not once per file", async () => {
    vi.useFakeTimers();
    vi.stubEnv("DEV", false);
    vi.stubGlobal("navigator", {
      serviceWorker: {
        controller: null, getRegistration: async () => undefined,
        addEventListener: () => {}, removeEventListener: () => {},
      },
    });
    let first = "";
    void precachedUrl("/a").then((url) => { first = url; });
    await vi.advanceTimersByTimeAsync(59_000);
    expect(first).toBe("");
    await vi.advanceTimersByTimeAsync(1_000);
    expect(first).toBe("/a");
    let second = "";
    void precachedUrl("/b").then((url) => { second = url; });
    await vi.advanceTimersByTimeAsync(0);
    expect(second).toBe("/b");
  });
});
