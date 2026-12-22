// The flight between cities: the big building files wait for the landing, the picture under the
// map is there only in flight (docs/city-switch-plan.md).
import { DATA_CITIES } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import bounds from "../src/features/map/flight-picture.json";
import { createFlightPicture } from "../src/features/map/flight-picture.ts";
import { createLandingGate } from "../src/features/map/landing-gate.ts";

describe("the landing gate", () => {
  const setup = () => {
    const gate = createLandingGate();
    const done: string[] = [];
    return { gate, done, put: (key: string, what: string) => gate.run(key, () => done.push(what)) };
  };

  it("runs at once without a flight", () => {
    const { done, put } = setup();
    put("buildings", "a");
    expect(done).toEqual(["a"]);
  });

  it("waits for the landing, with only the newest of each key, once", () => {
    const { gate, done, put } = setup();
    gate.takeOff();
    put("buildings", "old");
    put("unlisted", "grey");
    put("buildings", "new");
    expect(done).toEqual([]);
    gate.land();
    gate.land();
    expect(done.sort()).toEqual(["grey", "new"]);
    put("buildings", "later");
    expect(done).toContain("later");
  });

  it("forgets the files of a city left during the flight", () => {
    const { gate, done, put } = setup();
    gate.takeOff();
    put("buildings", "first city");
    gate.drop("buildings");
    gate.land();
    expect(done).toEqual([]);
  });
});

describe("the picture under the flight", () => {
  afterEach(() => vi.unstubAllGlobals());

  function setup(ok = true) {
    const asked = vi.fn(async () => new Response("picture", { status: ok ? 200 : 503 }));
    vi.stubGlobal("fetch", asked);
    vi.stubGlobal("createImageBitmap", async () => ({}));
    const sources = new Map<string, { updateImage(): void }>();
    const layers = new Map<string, unknown>();
    const map = {
      style: {}, getStyle: () => ({ layers: [{ id: "background", type: "background" }] }),
      getSource: (id: string) => sources.get(id),
      addSource: (id: string) => void sources.set(id, { updateImage: () => {} }),
      getLayer: (id: string) => layers.get(id),
      addLayer: (layer: { id: string }) => void layers.set(layer.id, layer),
      removeLayer: (id: string) => void layers.delete(id),
    };
    const picture = createFlightPicture(map as never);
    return { picture, layers, asked };
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

  it("is downloaded ahead once, and drawn only between take-off and landing", async () => {
    const { picture, layers, asked } = setup();
    picture.load();
    picture.load();
    await settle();
    expect(layers.size).toBe(0);
    picture.takeOff();
    expect(layers.size).toBe(1);
    picture.land();
    expect(layers.size).toBe(0);
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("arriving in flight it is drawn at once, after the landing not at all", async () => {
    const inFlight = setup();
    inFlight.picture.takeOff();
    await settle();
    expect(inFlight.layers.size).toBe(1);

    const late = setup();
    late.picture.takeOff();
    late.picture.land();
    await settle();
    expect(late.layers.size).toBe(0);
  });

  it("is asked for again after a failure", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { picture, layers, asked } = setup(false);
    picture.takeOff();
    await settle();
    expect(layers.size).toBe(0);
    picture.load();
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it("covers every city with data, with room to spare around its box", () => {
    const ROOM = 0.25; // about half a phone screen at the flight's highest point
    for (const area of DATA_CITIES.flatMap((city) => city.areas)) {
      expect(area.minLon - ROOM).toBeGreaterThan(bounds.west);
      expect(area.maxLon + ROOM).toBeLessThan(bounds.east);
      expect(area.minLat - ROOM).toBeGreaterThan(bounds.south);
      expect(area.maxLat + ROOM).toBeLessThan(bounds.north);
    }
  });
});
