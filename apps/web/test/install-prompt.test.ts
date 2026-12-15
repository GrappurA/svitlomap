import { describe, expect, it, vi } from "vitest";
import { createInstallPrompt } from "../src/state/install-prompt.ts";

describe("install prompt", () => {
  it("does nothing without an offer", async () => {
    const prompt = createInstallPrompt();
    await prompt.install();
    expect(prompt.getState()).toBe("none");
  });

  it("asks once for repeated taps and remembers a yes", async () => {
    const prompt = createInstallPrompt();
    const ask = vi.fn(async () => true);
    prompt.offered(ask);
    const first = prompt.install();
    expect(prompt.getState()).toBe("asking");
    await Promise.all([first, prompt.install()]);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(prompt.getState()).toBe("installed");
  });

  it("drops a used offer after a no or a failure", async () => {
    for (const ask of [async () => false, async () => { throw new Error("no"); }]) {
      const prompt = createInstallPrompt();
      prompt.offered(ask);
      await prompt.install();
      expect(prompt.getState()).toBe("none");
    }
  });

  it("keeps a new offer that came while asking", async () => {
    const prompt = createInstallPrompt();
    prompt.offered(async () => { prompt.offered(async () => true); return false; });
    await prompt.install();
    expect(prompt.getState()).toBe("ready");
  });

  it("stays installed when the browser reports it before the answer", async () => {
    const prompt = createInstallPrompt();
    prompt.offered(async () => { prompt.installed(); return false; });
    await prompt.install();
    expect(prompt.getState()).toBe("installed");
  });
});
