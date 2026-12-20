// Switching the city inside the app: its data loads, the old load stops, «Де я» opens the city
// the phone is in (docs/city-switch-plan.md).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CITY_FLIGHT_MS, cityFlightEasing, moveDuring } from "../src/features/map/city-flight.ts";
import { FILE_KEYS } from "../src/city-data/manifest.ts";

const VINNYTSIA = { lat: 49.2331, lon: 28.4682 };
const LVIV = { lat: 49.84, lon: 24.03 };
const SEA = { lat: 40, lon: 0 };

interface Asked { url: string; signal: AbortSignal | undefined; answer(): void }
let asked: Asked[];
const paths = () => asked.map((one) => one.url);
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

const manifestOf = (city: string) => ({
  city, files: Object.fromEntries(FILE_KEYS.map((key) =>
    [key, { name: `${key}.${city}.json`, size: 10, packed: 5 }])),
});
const bodyOf = (url: string) =>
  url.endsWith("manifest.json") ? JSON.stringify(manifestOf(url.split("/")[2]!)) : url;

/** Answers everything waiting, until nothing more is asked. */
async function answerAll() {
  for (let done = 0; ; ) {
    await settle();
    if (done === asked.length) return;
    while (done < asked.length) asked[done++]!.answer();
  }
}

async function fresh() {
  vi.resetModules();
  const store = await import("../src/city-data/current-city.ts");
  const { followOpenCity } = await import("../src/city-data/load-city.ts");
  const files = await import("../src/city-data/city-files.ts");
  const { loadProgress } = await import("../src/city-data/load-progress.ts");
  return { ...store, followOpenCity, ...files, loadProgress };
}

beforeEach(() => {
  asked = [];
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => new Promise((resolve, reject) => {
    const signal = init?.signal ?? undefined;
    signal?.addEventListener("abort", () => reject(new DOMException("stopped", "AbortError")));
    asked.push({ url, signal, answer: () => resolve(new Response(bodyOf(url))) });
  }));
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("the open city's data", () => {
  it("loads on a switch, and the old city's files leave the screen at once", async () => {
    const app = await fresh();
    const told: (string | null)[] = [];
    app.onCityFile("zones", (file) => void told.push(file === null ? null : "file"));
    app.followOpenCity();
    await answerAll();
    expect(await app.currentFile("zones")!.blob!.text()).toBe("/data/lviv/zones.lviv.json");

    app.setCity("vinnytsia");
    expect(app.currentFile("zones")).toBeNull();
    expect(told).toEqual(["file", null]);
    await answerAll();
    for (const key of FILE_KEYS) {
      expect(await app.currentFile(key)!.blob!.text()).toBe(`/data/vinnytsia/${key}.vinnytsia.json`);
    }
    expect(app.loadProgress.get().kind).toBeNull();
  });

  it("a switch stops the old city's downloads, which then deliver and fail nothing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const app = await fresh();
    app.followOpenCity();
    await settle();
    asked[0]!.answer(); // Lviv's manifest; its zones are now on the way
    await settle();
    expect(paths()).toEqual(["/data/lviv/manifest.json", "/data/lviv/zones.lviv.json"]);

    app.setCity("vinnytsia");
    expect(asked[1]!.signal!.aborted).toBe(true);
    await settle();
    expect(app.currentFile("zones")).toBeNull();
    await answerAll();
    expect(paths().filter((path) => path.startsWith("/data/lviv/"))).toHaveLength(2);
    expect(await app.currentFile("zones")!.blob!.text()).toBe("/data/vinnytsia/zones.vinnytsia.json");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("there and back quickly ends with the first city's files", async () => {
    const app = await fresh();
    app.followOpenCity();
    app.setCity("vinnytsia");
    app.setCity("lviv");
    await answerAll();
    for (const key of FILE_KEYS) {
      expect(await app.currentFile(key)!.blob!.text()).toBe(`/data/lviv/${key}.lviv.json`);
    }
    expect(app.loadProgress.get().kind).toBeNull();
  });
});

describe("the phone found in another city", () => {
  async function found(by: "hand" | "auto") {
    const app = await fresh();
    const { readChoice, writeChoice } = await import("../src/state/city-choice.ts");
    const { cityToast } = await import("../src/state/city-toast.ts");
    const follow = await import("../src/features/city/follow-point.ts");
    writeChoice({ city: "lviv", by, locationOk: true });
    return { ...app, readChoice, cityToast, ...follow };
  }

  it("opens it at the phone's point, with the message, and keeps a hand choice", async () => {
    const app = await found("hand");
    app.openCityAt(VINNYTSIA, true);
    expect(app.getCity()).toBe("vinnytsia");
    expect(app.takeLanding()).toEqual(VINNYTSIA);
    expect(app.takeLanding()).toBeNull();
    expect(app.readChoice()).toEqual({ city: "vinnytsia", by: "hand", locationOk: true });
    expect(app.cityToast()).toMatchObject({ from: { id: "lviv" }, to: { id: "vinnytsia" } });
  });

  it("an automatic choice stays automatic; the start-up check lands on the centre", async () => {
    const app = await found("auto");
    app.openCityAt(VINNYTSIA, false);
    expect(app.readChoice()!.by).toBe("auto");
    expect(app.takeLanding()).toBeNull();
  });

  it("changes nothing in the open city or outside all cities", async () => {
    const app = await found("hand");
    for (const point of [LVIV, SEA]) {
      expect(app.inOtherCity(point)).toBe(false);
      app.openCityAt(point, true);
    }
    expect(app.getCity()).toBe("lviv");
    expect(app.cityToast()).toBeNull();
    expect([LVIV, SEA, VINNYTSIA].map(app.inOpenCity)).toEqual([true, false, false]);
  });
});

describe("a move of the map around the flight between cities", () => {
  const flight = { to: VINNYTSIA, ends: 5000 };

  it("is not repeated when the flight already goes to that point", () => {
    expect(moveDuring(flight, { ...VINNYTSIA }, 3001)).toBeNull();
  });

  it("to another point ends when the flight would have", () => {
    expect(moveDuring(flight, LVIV, 3500)).toEqual({ duration: 1500 });
    expect(moveDuring({ to: null, ends: 5000 }, LVIV, 3000)).toEqual({ duration: 2000 });
  });

  it("the flight stays under the 2 seconds the user asked for", () => {
    expect(CITY_FLIGHT_MS).toBeLessThan(2000);
  });

  it("the flight starts and lands softly and is fast in the middle", () => {
    expect([0, 0.5, 1].map(cityFlightEasing)).toEqual([0, 0.5, 1]);
    expect(cityFlightEasing(0.25)).toBeLessThan(0.1);
    expect(cityFlightEasing(0.75)).toBeGreaterThan(0.9);
  });

  it("is as always without a flight or after it", () => {
    expect(moveDuring(null, LVIV, 3500)).toEqual({});
    expect(moveDuring(flight, VINNYTSIA, 5000)).toEqual({});
  });
});
