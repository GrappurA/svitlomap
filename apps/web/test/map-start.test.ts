// What the map does first (docs/map-speed-plan.md): the style is changed before the map is made,
// saved files come in load order.
import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UKRAINIAN_NAME } from "../src/features/map/basemap-labels.ts";
import {
  buildingsBeforeId, FALLBACK_STYLE, loadBaseStyle, prepareStyle, STYLE_URL,
} from "../src/features/map/base-style.ts";
import { FILE_KEYS } from "../src/city-data/manifest.ts";

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
afterEach(() => vi.unstubAllGlobals());

const LAYERS = [
  { id: "background", type: "background" },
  { id: "building", type: "fill", source: "s" },
  { id: "building-3d", type: "fill-extrusion", source: "s", layout: {} },
  { id: "road_shield", type: "symbol", source: "s", layout: { "text-field": "{ref}" } },
  { id: "label_city", type: "symbol", source: "s", layout: { "text-field": "{name}", "text-size": 12 } },
] as LayerSpecification[];
const STYLE: StyleSpecification = { version: 8, sources: {}, layers: LAYERS };

describe("the background style", () => {
  it("gets Ukrainian names and loses its 3D buildings; the rest stays, and so does the original", () => {
    const before = structuredClone(STYLE);
    const { layers } = prepareStyle(STYLE);
    expect(STYLE).toEqual(before);
    expect(layers.map((layer) => layer.id)).toEqual(LAYERS.map((layer) => layer.id));
    expect(layers[4]!.layout).toEqual({ "text-field": UKRAINIAN_NAME, "text-size": 12 });
    expect(layers[2]!.layout).toEqual({ visibility: "none" });
    for (const index of [0, 1, 3]) expect(layers[index]).toBe(LAYERS[index]);
  });

  it("our layers go right above its buildings, else under the labels, else on top", () => {
    expect(buildingsBeforeId(LAYERS)).toBe("road_shield");
    expect(buildingsBeforeId([LAYERS[0]!, LAYERS[4]!])).toBe("label_city");
    expect(buildingsBeforeId(FALLBACK_STYLE.layers)).toBeUndefined();
  });

  it("is plain when it cannot be loaded", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    expect(await loadBaseStyle()).toBe(FALLBACK_STYLE);
  });

  it("is asked for early at the address the map uses", () => {
    const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    expect(page).toContain(`<link rel="preload" href="${STYLE_URL}" as="fetch" crossorigin />`);
  });
});

describe("saved files", () => {
  it("are shown in load order, and a switch half-way stops the rest", async () => {
    vi.resetModules();
    const reads: { url: string; answer(): void }[] = [];
    const url = (city: string, key: string) => `https://x.test/data/${city}/${key}.1.json`;
    const saved = ["lviv", "vinnytsia"].flatMap((city) => FILE_KEYS.map((key) => url(city, key)));
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    vi.stubGlobal("caches", {
      delete: async () => true,
      open: async () => ({
        keys: async () => [...saved].reverse().map((one) => ({ url: one })),
        match: (path: string) => new Promise((resolve) =>
          reads.push({ url: path, answer: () => resolve(new Response(path)) })),
      }),
    });
    const { setCity } = await import("../src/city-data/current-city.ts");
    const { followOpenCity } = await import("../src/city-data/load-city.ts");
    const { onCityFile } = await import("../src/city-data/city-files.ts");
    const told: string[] = [];
    for (const key of FILE_KEYS) {
      onCityFile(key, (file) => void (file && told.push(file.blob ? key : `${key} failed`)));
    }
    const stop = followOpenCity();
    await settle();
    expect(reads.map((read) => read.url)).toEqual(["/data/lviv/zones.1.json"]);
    reads[0]!.answer();
    await settle();
    expect(told).toEqual(["zones"]);

    setCity("vinnytsia"); // places of Lviv are being read
    reads[1]!.answer();
    for (let at = 2; at < reads.length || at < 2 + FILE_KEYS.length; at++) {
      await settle();
      reads[at]!.answer();
    }
    await settle();
    expect(told).toEqual(["zones", ...FILE_KEYS]);
    expect(reads.slice(2).map((read) => read.url))
      .toEqual(FILE_KEYS.map((key) => `/data/vinnytsia/${key}.1.json`));
    stop();
  });
});
