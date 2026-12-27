import { createExpression, latest, featureFilter } from "@maplibre/maplibre-gl-style-spec";
import {
  type PowerReport, type ReportFeed, type ScheduleGroups, SUBQUEUES, type Subqueue,
} from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { STATUS_COLORS } from "../src/app/status-style.ts";
import { type SubqueueStatuses, colorExpression, stripeImages } from "../src/features/map/building-paint.ts";
import { sampleFilter } from "../src/features/map/override-layer.ts";
import {
  overrideStripeFilter, overrideStripePattern, scheduleStripeOpacity, stripedKey, stripedOverrides,
  withOverrideColor,
} from "../src/features/map/override-paint.ts";
import {
  type BuildingSample, activeReports, computeOverrides, diffOverrides, isIdle,
} from "../src/features/map/override-rules.ts";
import { type SampleCache, addPieces, parseQ, samples } from "../src/features/map/override-samples.ts";

const NOW = new Date("2026-12-13T12:00:00Z"); // 14:00 in Kyiv
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const HERE = { lat: 49.84, lon: 24.03 };
const north = (metres: number) => ({ lat: HERE.lat + metres / 111_320, lon: HERE.lon });

const noOutages = Object.fromEntries(SUBQUEUES.map((s) => [s, []])) as unknown as ScheduleGroups;
const allGreen = Object.fromEntries(SUBQUEUES.map((s) => [s, "green"])) as SubqueueStatuses;

function report(device: number, value: "on" | "off", part: Partial<PowerReport> = {}): PowerReport {
  return { subqueue: "1.1", buildingId: 1, ...HERE, value, device, at: ago(5), ...part };
}
const feed = (power: PowerReport[]): ReportFeed => ({ power, sockets: [], crowds: [], places: [] });
const building = (id: number, q: Subqueue[], metres = 0): BuildingSample => ({ id, q, ...north(metres) });

function overrides(buildings: BuildingSample[], power: PowerReport[], now = NOW) {
  return computeOverrides(buildings, activeReports(feed(power), now), allGreen, noOutages, now);
}

describe("activeReports", () => {
  it("is idle for an empty, stale or lone feed", () => {
    expect(isIdle(activeReports(feed([]), NOW))).toBe(true);
    expect(isIdle(activeReports(feed([report(1, "off", { at: ago(61) }), report(2, "off", { at: ago(70) })]), NOW))).toBe(true);
    expect(isIdle(activeReports(feed([report(1, "off"), report(1, "off")]), NOW))).toBe(true);
    expect(isIdle(activeReports(feed([report(1, "off"), report(2, "off")]), NOW))).toBe(false);
  });

  it("needs five devices before an unknown building is worth checking", () => {
    const unknown = [1, 2, 3, 4].map((d) => report(d, "on", { subqueue: null, buildingId: 9 }));
    expect(isIdle(activeReports(feed(unknown), NOW))).toBe(true);
    unknown.push(report(5, "on", { subqueue: null, buildingId: 9 }));
    expect(isIdle(activeReports(feed(unknown), NOW))).toBe(false);
  });
});

describe("computeOverrides", () => {
  const confirmedOff = [report(1, "off"), report(2, "off", { at: ago(10) })];

  it("recolours buildings of the reported subqueue within reach only", () => {
    const { masks } = overrides([
      building(1, ["1.1"]), building(2, ["1.1"], 290), building(3, ["1.1"], 320),
      building(4, ["1.2"]), building(5, []),
    ], confirmedOff);
    expect([...masks]).toEqual([[1, 4], [2, 4]]);
  });

  it("leaves a lone, disputed or schedule-matching report alone", () => {
    expect(overrides([building(1, ["1.1"])], [report(1, "off")]).masks.size).toBe(0);
    const tie = [report(1, "off"), report(2, "off"), report(3, "on"), report(4, "on")];
    expect(overrides([building(1, ["1.1"])], tie).masks.size).toBe(0);
    const on = [report(1, "on"), report(2, "on")];
    expect(overrides([building(1, ["1.1"])], on).masks.size).toBe(0);
  });

  it("keeps stripes where a building's subqueues now differ", () => {
    const { masks } = overrides([building(1, ["1.1", "1.2"]), building(2, ["1.1", "1.1"])], confirmedOff);
    expect(masks.get(1)).toBe(1 | 4);
    expect(masks.get(2)).toBe(4);
  });

  it("leaves a building with subqueues alone when reports call it unknown", () => {
    const unknown = [1, 2, 3, 4, 5].map((d) => report(d, "on", { subqueue: null, buildingId: 9 }));
    const house = { id: 9, q: ["2.1" as const], lat: 49.84, lon: 24.03 };
    expect(computeOverrides([house], activeReports(feed(unknown), NOW), allGreen, noOutages, NOW)
      .masks.size).toBe(0);
  });

  it("turns an unknown building only by its own five reports", () => {
    const power = [1, 2, 3, 4, 5].map((d) => report(d, "on", { subqueue: null, buildingId: 9 }));
    const { masks } = overrides([building(8, [])], power);
    expect([...masks]).toEqual([[9, 1]]);
  });

  it("ends when the reports age out", () => {
    const first = overrides([building(1, ["1.1"])], confirmedOff);
    expect(first.masks.size).toBe(1);
    expect(first.nextChange).toBe(Date.parse(ago(10)) + 60 * 60_000);
    const later = new Date(NOW.getTime() + 56 * 60_000);
    expect(overrides([building(1, ["1.1"])], confirmedOff, later).masks.size).toBe(0);
  });
});

describe("diffOverrides", () => {
  it("sets new and changed masks and clears the rest", () => {
    const diff = diffOverrides(new Map([[1, 4], [2, 1], [3, 4]]), new Map([[1, 4], [2, 4], [5, 1]]));
    expect(diff).toEqual({ set: [[2, 4], [5, 1]], clear: [3] });
  });
});

describe("samples", () => {
  it("reads q in either form and joins tile pieces of one building", () => {
    expect(parseQ(["1.1"])).toEqual(["1.1"]);
    expect(parseQ('["1.1","2.2"]')).toEqual(["1.1", "2.2"]);
    expect(parseQ("nonsense")).toEqual([]);
    const cache: SampleCache = new Map();
    const piece = (id: number | string, ring: number[][], q: unknown = ["1.1"]) =>
      ({ id, properties: { q }, geometry: { type: "Polygon", coordinates: [ring] } });
    addPieces(cache, [
      piece(7, [[24, 49], [24.001, 49], [24.001, 49.001]]),
      piece(7, [[24.001, 49], [24.003, 49.002]]),
      piece(8, [[24, 49]], null),
      piece("x", [[24, 49]]),
    ]);
    const [only, ...rest] = [...samples(cache)];
    expect(rest).toEqual([]);
    expect(only).toMatchObject({ id: 7, q: ["1.1"] });
    expect(only!.lat).toBeCloseTo(49.001, 9);
    expect(only!.lon).toBeCloseTo(24.0015, 9);
  });
});

// Evaluate with the real MapLibre expression engine, as the map would.
function evaluate(expression: unknown, property: string, id: number, props: object, state: object, zoom = 15) {
  const spec = (latest as unknown as Record<string, Record<string, unknown>>).paint_fill![property];
  const parsed = createExpression(expression, property, spec as never);
  if (parsed.result !== "success") throw new Error(JSON.stringify(parsed.value));
  return parsed.value.evaluateWithoutErrorHandling(
    { zoom }, { type: 3, id, properties: props } as never, state as never, undefined,
    stripeImages().map((i) => i.name),
  );
}

function filterMatches(filter: unknown, id: number, props: object): boolean {
  const parsed = createExpression(filter, (latest as unknown as { filter: unknown }).filter as never);
  if (parsed.result !== "success") throw new Error(JSON.stringify(parsed.value));
  return parsed.value.evaluate({ zoom: 15 }, { type: 3, id, properties: props } as never) as boolean;
}

describe("override paint", () => {
  const color = withOverrideColor(colorExpression(allGreen));
  const rgba = (c: { a: number; toString(): string }) => (c.a === 0 ? "transparent" : c.toString());
  const css = (hex: string) => {
    const n = Number.parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},1)`;
  };

  it("keeps the schedule colour without feature state", () => {
    expect(rgba(evaluate(color, "fill-color", 1, { q: ["1.1"] }, {}))).toBe(css(STATUS_COLORS.green));
    expect(rgba(evaluate(color, "fill-color", 1, {}, {}))).toBe(css(STATUS_COLORS.grey));
  });

  it("uses the override mask, transparent when striped", () => {
    expect(rgba(evaluate(color, "fill-color", 1, { q: ["1.1"] }, { m: 4 }))).toBe(css(STATUS_COLORS.red));
    expect(rgba(evaluate(color, "fill-color", 1, {}, { m: 1 }))).toBe(css(STATUS_COLORS.green));
    expect(rgba(evaluate(color, "fill-color", 1, { q: ["1.1"] }, { m: 5 }))).toBe("transparent");
  });

  it("hides the schedule stripes of an overridden building", () => {
    const opacity = scheduleStripeOpacity(0.6);
    expect(evaluate(opacity, "fill-opacity", 1, {}, {})).toBeCloseTo(0.6);
    expect(evaluate(opacity, "fill-opacity", 1, {}, { m: 4 })).toBe(0);
    expect(evaluate(opacity, "fill-opacity", 1, {}, {}, 14)).toBe(0);
  });

  it("stripes overridden buildings by id", () => {
    const groups = stripedOverrides(new Map([[10, 5], [11, 4], [12, 5], [13, 6]]));
    expect([...groups]).toEqual([[5, [10, 12]], [6, [13]]]);
    expect(stripedKey(groups)).toBe("[[5,[10,12]],[6,[13]]]");
    const filter = overrideStripeFilter(groups);
    expect([10, 11, 12, 13].map((id) => filterMatches(filter, id, {}))).toEqual([true, false, true, true]);
    const pattern = overrideStripePattern(groups);
    expect(String(evaluate(pattern, "fill-pattern", 12, {}, {}).name)).toBe("stripes-5");
    expect(String(evaluate(pattern, "fill-pattern", 13, {}, {}).name)).toBe("stripes-6");
    expect(filterMatches(overrideStripeFilter(new Map()), 10, {})).toBe(false);
  });

  it("finds buildings by subqueue in either form of q", () => {
    const filter = sampleFilter(["1.1", "2.2"], []);
    expect(filterMatches(filter, 1, { q: ["2.2"] })).toBe(true);
    expect(filterMatches(filter, 1, { q: '["1.1","1.2"]' })).toBe(true);
    expect(filterMatches(filter, 1, { q: ["1.2"] })).toBe(false);
    expect(filterMatches(filter, 1, {})).toBe(false);
  });

  it("also finds buildings by id, as querySourceFeatures reads the filter", () => {
    const { filter } = featureFilter(sampleFilter(["1.1"], [7]), "filter");
    const found = (id: number, q: string[]) =>
      filter({ zoom: 15 }, { type: 3, id, properties: { q } });
    expect([found(7, []), found(8, ["1.1"]), found(8, ["2.1"])]).toEqual([true, true, false]);
    expect(featureFilter(sampleFilter([], [7]), "filter").filter(
      { zoom: 15 }, { type: 3, id: 7, properties: {} })).toBe(true);
  });
});
