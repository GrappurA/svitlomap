import { createExpression, latest } from "@maplibre/maplibre-gl-style-spec";
import { type ScheduleGroups, SUBQUEUES } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { STATUS_COLORS } from "../src/app/status-style.ts";
import {
  type SubqueueStatuses, buildingMask, colorExpression, isStriped, patternExpression,
  stripeImages, subqueueStatuses,
} from "../src/features/map/building-paint.ts";
import { placeFeatures, routeUrl, statusKey } from "../src/features/map/place-info.ts";
import { BAND, hexToRgb, stripePixels } from "../src/features/map/stripe-image.ts";

const NO_REPORTS = { power: [], sockets: [], crowds: [], places: [] };
const at = (time: string) => new Date(`2026-12-13T${time}:00+02:00`);

function allGreen(): SubqueueStatuses {
  return Object.fromEntries(SUBQUEUES.map((s) => [s, "green"])) as SubqueueStatuses;
}

const statuses: SubqueueStatuses = { ...allGreen(), "1.2": "red", "2.1": "yellow", "3.1": "grey" };

// Evaluate with the real MapLibre expression engine, as the map would.
function evaluate(expression: unknown, property: string, props: Record<string, unknown>) {
  const spec = (latest as unknown as Record<string, Record<string, unknown>>).paint_fill![property];
  const parsed = createExpression(expression, property, spec as never);
  if (parsed.result !== "success") throw new Error(JSON.stringify(parsed.value));
  return parsed.value.evaluateWithoutErrorHandling(
    { zoom: 15 }, { type: 2, properties: props } as never, {}, undefined, stripeImages().map((i) => i.name),
  );
}

const color = (q: unknown) => {
  const c = evaluate(colorExpression(statuses), "fill-color", q === undefined ? {} : { q });
  return c.a === 0 ? "transparent" : c.toString();
};
const pattern = (q: unknown) =>
  String(evaluate(patternExpression(statuses), "fill-pattern", q === undefined ? {} : { q }).name);
const css = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},1)`;
};

describe("building colours", () => {
  it.each([
    [undefined, "grey"], [[], "grey"], [["1.1"], "green"], [["1.1", "4.1"], "green"],
    [["1.2"], "red"], [["2.1"], "yellow"], [["3.1"], "grey"], [["9.9"], "grey"],
  ] as const)("q=%j is %s", (q, status) => {
    expect(color(q)).toBe(css(STATUS_COLORS[status]));
  });

  it("does not confuse 1.1 with 1.2", () => {
    expect(color(["1.1"])).toBe(css(STATUS_COLORS.green));
    expect(color(["1.2"])).toBe(css(STATUS_COLORS.red));
  });

  it("stripes buildings whose subqueues disagree", () => {
    expect(color(["1.1", "1.2"])).toBe("transparent");
    expect(pattern(["1.1", "1.2"])).toBe("stripes-5");
    expect(pattern(["1.2", "2.1", "3.1"])).toBe("stripes-14");
    expect(pattern(["1.1"])).toBe("stripes-1");
    expect(isStriped(1)).toBe(false);
    expect(stripeImages()[1]!.statuses).toEqual([]);
  });

  it("works when q arrives as a JSON string", () => {
    expect(pattern(JSON.stringify(["1.1", "1.2"]))).toBe("stripes-5");
    expect(color(JSON.stringify(["2.1"]))).toBe(css(STATUS_COLORS.yellow));
  });

  it("matches the plain JS rule", () => {
    expect(buildingMask(["1.1", "1.2"], statuses)).toBe(5);
    expect(buildingMask(undefined, statuses)).toBe(0);
  });

  it("stays small and depends only on the 12 statuses", () => {
    expect(JSON.stringify(colorExpression(statuses)).length).toBeLessThan(1200);
  });

  it("is all grey without a schedule", () => {
    const grey = subqueueStatuses(null, at("12:00"));
    expect(new Set(Object.values(grey))).toEqual(new Set(["grey"]));
  });

  it("follows the schedule", () => {
    const groups = Object.fromEntries(SUBQUEUES.map((s) => [s, []])) as unknown as ScheduleGroups;
    groups["1.1"] = [{ from: "14:00", to: "17:00" }];
    groups["2.1"] = null;
    const result = subqueueStatuses(groups, at("15:00"));
    expect([result["1.1"], result["2.1"], result["1.2"]]).toEqual(["red", "grey", "green"]);
  });
});

describe("stripe image", () => {
  it("tiles diagonally with one band per colour", () => {
    const image = stripePixels([STATUS_COLORS.green, STATUS_COLORS.red]);
    expect(image.width).toBe(2 * BAND);
    const px = (x: number, y: number) => Array.from(image.data.slice((y * image.width + x) * 4, (y * image.width + x) * 4 + 3));
    expect(px(0, 0)).toEqual(hexToRgb(STATUS_COLORS.green));
    expect(px(BAND, 0)).toEqual(hexToRgb(STATUS_COLORS.red));
    expect(px(BAND - 1, 1)).toEqual(hexToRgb(STATUS_COLORS.red));
  });

  it("is a transparent pixel without colours", () => {
    expect(stripePixels([])).toEqual({ width: 1, height: 1, data: new Uint8Array(4) });
  });
});

describe("places", () => {
  const place = {
    id: "a", name: "Кава", category: "cafe" as const, lat: 49.84, lon: 24.03,
    openingHours: null, source: "osm" as const, subqueues: ["1.1" as const], generator: false,
  };

  it("carries status and sort key, and the key changes only with colour", () => {
    const groups = Object.fromEntries(SUBQUEUES.map((s) => [s, []])) as unknown as ScheduleGroups;
    groups["1.1"] = [{ from: "14:00", to: "17:00" }];
    const before = placeFeatures([place], groups, NO_REPORTS, at("12:00"));
    expect(before.features[0]!.properties).toEqual({ id: "a", s: "green", k: 3 });
    expect(statusKey(placeFeatures([place], groups, NO_REPORTS, at("12:30")))).toBe(statusKey(before));
    expect(placeFeatures([place], groups, NO_REPORTS, at("15:00")).features[0]!.properties.s).toBe("red");
    expect(placeFeatures([{ ...place, generator: true }], null, NO_REPORTS, at("15:00")).features[0]!.properties.s)
      .toBe("green");
  });

  it("turns red when sockets are reported off, and green when on", () => {
    const groups = Object.fromEntries(SUBQUEUES.map((s) => [s, []])) as unknown as ScheduleGroups;
    const now = at("12:00");
    const socket = (value: "on" | "off") => ({
      power: [], crowds: [], places: [],
      sockets: [{ placeId: "a", value, at: new Date(now.getTime() - 60_000).toISOString() }],
    });
    expect(placeFeatures([place], groups, socket("off"), now).features[0]!.properties.s).toBe("red");
    expect(placeFeatures([place], null, socket("on"), now).features[0]!.properties.s).toBe("green");
  });

  it("links to walking directions", () => {
    expect(routeUrl(49.84, 24.03)).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=49.84,24.03&travelmode=walking",
    );
  });
});
