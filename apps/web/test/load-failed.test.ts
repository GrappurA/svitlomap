// The inline script of index.html that reloads the page when its own files are missing.
import { describe, expect, it } from "vitest";
import page from "../index.html?raw";

const code = /<script id="load-guard">([\s\S]*?)<\/script>/.exec(page)![1];

const script = (src: string) => ({ tagName: "SCRIPT", src });
const link = (rel: string, href: string) => ({ tagName: "LINK", rel, href });
const OWN = script("https://x.test/assets/index-OLD.js");

function storage() {
  const kept = new Map<string, string>();
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
}

/** One load of the page. `session` carries over between loads, as in a browser tab. */
function open(session: ReturnType<typeof storage> | null, readyState = "interactive") {
  const heard = new Map<string, (event: unknown) => void>();
  const message = { hidden: true };
  const timers: { run: () => void; ms: number }[] = [];
  let reloads = 0;
  const window = {
    addEventListener: (name: string, run: (event: unknown) => void) => heard.set(name, run),
    removeEventListener: (name: string) => heard.delete(name),
    get sessionStorage() {
      if (!session) throw new Error("blocked");
      return session;
    },
  };
  const document = {
    readyState, getElementById: () => message,
    addEventListener: (name: string, run: (event: unknown) => void) => heard.set(name, run),
  };
  const location = { origin: "https://x.test", reload: () => void reloads++ };
  const setTimeout = (run: () => void, ms: number) => timers.push({ run, ms });
  new Function("window", "document", "location", "setTimeout", code)(window, document, location, setTimeout);
  return {
    message, timers,
    fail: (target: unknown) => heard.get("error")?.({ target }),
    fire: (name: string) => heard.get(name)?.({}),
    reloads: () => { timers.splice(0).forEach(({ run }) => run()); return reloads; },
  };
}

describe("a page whose files are missing", () => {
  it("reloads after 2 s, twice, then shows the message", () => {
    const session = storage();
    for (let load = 1; load <= 2; load++) {
      const tab = open(session);
      tab.fail(OWN);
      tab.fire("load");
      expect(tab.timers.map(({ ms }) => ms)).toEqual([2000]);
      expect(tab.reloads()).toBe(1);
      expect(tab.message.hidden).toBe(true);
    }
    const last = open(session);
    last.fail(OWN);
    expect(last.reloads()).toBe(0);
    expect(last.message.hidden).toBe(false);
  });

  it("reloads once when several files fail together", () => {
    const tab = open(storage());
    tab.fail(OWN);
    tab.fail(link("stylesheet", "https://x.test/assets/index-OLD.css"));
    expect(tab.reloads()).toBe(1);
  });

  it("starts counting again after a good start", () => {
    const session = storage();
    open(session).fail(OWN);
    open(session).fail(OWN);
    open(session).fire("load");
    const later = open(session);
    later.fail(OWN);
    expect(later.reloads()).toBe(1);
  });

  it("never loops when only the styles are missing and the app itself starts", () => {
    const session = storage();
    let reloads = 0;
    for (let load = 0; load < 5; load++) {
      const tab = open(session);
      tab.fail(link("stylesheet", "https://x.test/assets/index-OLD.css"));
      tab.fire("load");
      reloads += tab.reloads();
    }
    expect(reloads).toBe(2);
  });

  it("shows the message and does not reload without sessionStorage", () => {
    const tab = open(null);
    tab.fail(OWN);
    expect(tab.reloads()).toBe(0);
    expect(tab.message.hidden).toBe(false);
  });

  it("waits for the page's end before showing the message", () => {
    const tab = open(null, "loading");
    tab.fail(OWN);
    expect(tab.message.hidden).toBe(true);
    tab.fire("DOMContentLoaded");
    expect(tab.message.hidden).toBe(false);
  });

  it("leaves other failures alone: pictures, other sites, preloads, anything after the start", () => {
    const tab = open(storage());
    tab.fail({ tagName: "IMG", src: "https://x.test/assets/a.webp" });
    tab.fail(script("https://other.test/a.js"));
    tab.fail(link("modulepreload", "https://x.test/assets/maplibre-OLD.js"));
    tab.fail({}); // an error thrown by code: the target is the window
    tab.fire("load");
    tab.fail(OWN);
    expect(tab.reloads()).toBe(0);
    expect(tab.message.hidden).toBe(true);
  });
});
