import { describe, expect, it, vi } from "vitest";
import { planFiles, savedNames } from "../src/city-data/file-plan.ts";
import { IDLE, badgeText, loadProgress, percent } from "../src/city-data/load-progress.ts";
import { type CityManifest, FILE_KEYS, readManifest } from "../src/city-data/manifest.ts";
// @ts-expect-error a plain build script without types
import { fileEntry } from "../scripts/city-set.mjs";

const FOLDER = "/data/lviv/";
const entry = (name: string, size = 100) => ({ name, size, packed: size / 10 });
const manifest: CityManifest = {
  city: "lviv",
  files: {
    zones: entry("zones.new.geojson", 400), places: entry("places.a.json", 50),
    buildings: entry("buildings.b.geojson", 600), streets: entry("streets.c.json", 20),
    unlisted: entry("unlisted.d.geojson", 900),
  },
};
const allSaved = new Map(FILE_KEYS.map((key) => [key, [manifest.files[key].name]]));

describe("saved city files", () => {
  it("are grouped by key, only for this city's folder, last saved last", () => {
    const names = savedNames([
      "https://s.test/data/lviv/zones.old.geojson",
      "https://s.test/data/vinnytsia/zones.x.geojson",
      "https://s.test/data/lviv/zones.new.geojson",
      "https://s.test/data/lviv/manifest.json",
      "https://s.test/data/lviv/places.a.json",
    ], FOLDER);
    expect([...names]).toEqual([
      ["zones", ["zones.old.geojson", "zones.new.geojson"]], ["places", ["places.a.json"]],
    ]);
  });
});

describe("the file plan", () => {
  it("downloads everything in load order on a first visit", () => {
    const plan = planFiles(new Map(), manifest);
    expect(plan.kind).toBe("first");
    expect(plan.steps.map((s) => s.fetch?.name)).toEqual(FILE_KEYS.map((k) => manifest.files[k].name));
    expect(plan.steps.every((s) => s.saved === null && s.obsolete.length === 0)).toBe(true);
    expect(plan.total).toBe(400 + 50 + 600 + 20 + 900);
  });

  it("downloads nothing when every file is saved", () => {
    const plan = planFiles(allSaved, manifest);
    expect(plan.total).toBe(0);
    expect(plan.steps.every((s) => s.fetch === null && s.saved === manifest.files[s.key].name)).toBe(true);
  });

  it("shows the old file, downloads only the changed one, and then deletes the old", () => {
    const saved = new Map(allSaved).set("zones", ["zones.old.geojson"]);
    const plan = planFiles(saved, manifest);
    expect(plan.kind).toBe("update");
    expect(plan.total).toBe(400);
    const zones = plan.steps[0]!;
    expect(zones).toEqual({
      key: "zones", saved: "zones.old.geojson", fetch: manifest.files.zones,
      obsolete: ["zones.old.geojson"],
    });
  });

  it("offline shows what is saved and downloads nothing", () => {
    const saved = new Map([["zones" as const, ["zones.a.geojson", "zones.b.geojson"]]]);
    const plan = planFiles(saved, null);
    expect(plan.total).toBe(0);
    expect(plan.steps[0]).toMatchObject({ saved: "zones.b.geojson", obsolete: ["zones.a.geojson"] });
    expect(plan.steps[1]).toMatchObject({ saved: null, fetch: null });
  });

  it("keeps the saved copy the manifest names, even when a newer one is saved too", () => {
    const saved = new Map(allSaved).set("zones", ["zones.new.geojson", "zones.other.geojson"]);
    const plan = planFiles(saved, manifest);
    expect(plan.steps[0]).toMatchObject({
      saved: "zones.new.geojson", fetch: null, obsolete: ["zones.other.geojson"],
    });
  });
});

describe("the manifest", () => {
  it("is used only when it names every file of this city", () => {
    expect(readManifest(manifest, "lviv")).toBe(manifest);
    expect(readManifest(manifest, "vinnytsia")).toBeNull();
    expect(readManifest({ city: "lviv", files: { zones: manifest.files.zones } }, "lviv")).toBeNull();
    const bad = { ...manifest, files: { ...manifest.files, zones: entry("../x.geojson") } };
    expect(readManifest(bad, "lviv")).toBeNull();
    expect(readManifest(null, "lviv")).toBeNull();
  });

  it("gets a hashed name per content from the build", () => {
    const a = fileEntry("zones", "geojson", Buffer.from("a"), 5);
    expect(a.name).toMatch(/^zones\.[0-9a-f]{10}\.geojson$/);
    expect(a).toMatchObject({ size: 1, packed: 5 });
    expect(fileEntry("zones", "geojson", Buffer.from("b"), 5).name).not.toBe(a.name);
  });
});

describe("the loading badge", () => {
  it("says what happens and how far it got", () => {
    expect(badgeText(IDLE)).toBeNull();
    expect(badgeText({ kind: "first", received: 40, total: 100 })).toBe("Завантажую карту… 40%");
    expect(badgeText({ kind: "update", received: 5, total: 1000 })).toBe("Оновлюю карту… 0%");
    expect(percent({ kind: "first", received: 100, total: 100 })).toBe(99);
  });

  it("tells readers only when the shown percent moves", () => {
    const listener = vi.fn();
    const stop = loadProgress.subscribe(listener);
    loadProgress.start("first", 1000);
    loadProgress.add(3);
    loadProgress.add(3);
    expect(listener).toHaveBeenCalledTimes(1);
    loadProgress.add(10);
    expect(loadProgress.get()).toEqual({ kind: "first", received: 16, total: 1000 });
    expect(listener).toHaveBeenCalledTimes(2);
    loadProgress.finish();
    expect(loadProgress.get()).toEqual(IDLE);
    stop();
  });
});
