import { createExpression, featureFilter, latest } from "@maplibre/maplibre-gl-style-spec";
import { SUBQUEUES } from "@svitlomap/shared";
import type { LayerSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { STATUS_COLORS } from "../src/app/status-style.ts";
import { UKRAINIAN_NAME, nameLabelLayers } from "../src/features/map/basemap-labels.ts";
import type { SubqueueStatuses } from "../src/features/map/building-paint.ts";
import { FADE_END, FADE_START, fadeIn, fadeOut } from "../src/features/map/map-zoom.ts";
import {
  BORDER_OFFSET, ZONE_FILL_FILTER, borderColor, borderFilter, statusOf, zoneFillColor,
} from "../src/features/map/zone-paint.ts";

const statuses: SubqueueStatuses = {
  ...(Object.fromEntries(SUBQUEUES.map((s) => [s, "green"])) as SubqueueStatuses),
  "1.2": "red", "2.1": "yellow", "3.1": "grey", "4.2": "red",
};

type Props = Record<string, unknown>;
const spec = latest as unknown as Record<string, Record<string, unknown>>;

// Evaluate with the real MapLibre expression engine, as the map would.
function evaluate(expression: unknown, group: string, property: string, props: Props, zoom = 13) {
  const parsed = createExpression(expression, `layers[0].${property}`, spec[group]![property] as never);
  if (parsed.result !== "success") throw new Error(JSON.stringify(parsed.value));
  return parsed.value.evaluateWithoutErrorHandling({ zoom }, { type: 2, properties: props } as never);
}

function passes(filter: unknown, props: Props, type: 2 | 3 = 2): boolean {
  return featureFilter(filter as never, "layers[0].filter").filter({ zoom: 13 }, { type, properties: props } as never);
}

const colorText = (c: { a: number; toString(): string }) => (c.a === 0 ? "transparent" : c.toString());
const css = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},1)`;
};

describe("zone fill", () => {
  const fill = (props: Props) => colorText(evaluate(zoneFillColor(statuses), "paint_fill", "fill-color", props));

  it.each([["1.1", "green"], ["1.2", "red"], ["2.1", "yellow"], ["3.1", "grey"]] as const)(
    "z=%s is %s", (z, status) => {
      expect(fill({ z })).toBe(css(STATUS_COLORS[status]));
    },
  );

  it("is transparent without a known subqueue", () => {
    expect(fill({})).toBe("transparent");
    expect(fill({ z: "9.9" })).toBe("transparent");
  });

  it("takes only blocks, not borders", () => {
    expect(passes(ZONE_FILL_FILTER, { z: "1.1" }, 3)).toBe(true);
    expect(passes(ZONE_FILL_FILTER, { a: "1.1", b: "1.2" })).toBe(false);
  });

  it("stays small", () => {
    expect(JSON.stringify(zoneFillColor(statuses)).length).toBeLessThan(400);
  });
});

describe("zone borders", () => {
  const shown = (side: "a" | "b", props: Props) => passes(borderFilter(side, statuses), props);
  const color = (side: "a" | "b", props: Props) =>
    colorText(evaluate(borderColor(side, statuses), "paint_line", "line-color", props));

  it("draws both sides where the statuses differ, each in its own colour", () => {
    const line = { a: "1.1", b: "1.2" };
    expect([shown("a", line), shown("b", line)]).toEqual([true, true]);
    expect(color("a", line)).toBe(css(STATUS_COLORS.green));
    expect(color("b", line)).toBe(css(STATUS_COLORS.red));
  });

  it("draws nothing between different subqueues with the same status", () => {
    const line = { a: "1.2", b: "4.2" };
    expect([shown("a", line), shown("b", line)]).toEqual([false, false]);
    expect([shown("a", { a: "1.1", b: "1.1" }), shown("b", { a: "1.1", b: "1.1" })]).toEqual([false, false]);
  });

  it("draws only the coloured side next to an uncoloured area", () => {
    expect([shown("a", { a: "1.2" }), shown("b", { a: "1.2" })]).toEqual([true, false]);
    expect([shown("a", { b: "2.1" }), shown("b", { b: "2.1" })]).toEqual([false, true]);
    expect([shown("a", { a: "9.9", b: "1.1" }), shown("b", { a: "9.9", b: "1.1" })]).toEqual([false, true]);
  });

  it("never draws block polygons as lines", () => {
    expect(shown("a", { z: "1.1" })).toBe(false);
    expect(shown("b", { z: "1.1" })).toBe(false);
  });

  it("follows status changes without touching the data", () => {
    const line = { a: "1.1", b: "1.2" };
    const calm = { ...statuses, "1.2": "green" } as SubqueueStatuses;
    expect(passes(borderFilter("a", calm), line)).toBe(false);
  });

  it("offsets each side inward: a to the right (positive), b to the left", () => {
    expect(BORDER_OFFSET.a).toBeGreaterThan(0);
    expect(BORDER_OFFSET.b).toBe(-BORDER_OFFSET.a);
  });

  it("names statuses, with none for a missing side", () => {
    const status = (props: Props) =>
      evaluate(["to-string", statusOf("a", statuses)], "layout_symbol", "text-field", props).toString();
    expect(status({ a: "2.1" })).toBe("yellow");
    expect(status({})).toBe("none");
  });
});

describe("zoom cross-fade", () => {
  const opacity = (expression: unknown, zoom: number) =>
    evaluate(expression, "paint_fill", "fill-opacity", {}, zoom) as number;

  it("shows zones before the fade and buildings after", () => {
    expect(opacity(fadeOut(0.4), 13)).toBeCloseTo(0.4);
    expect(opacity(fadeOut(0.4), FADE_START)).toBeCloseTo(0.4);
    expect(opacity(fadeOut(0.4), FADE_END)).toBe(0);
    expect(opacity(fadeIn(0.6), FADE_START)).toBe(0);
    expect(opacity(fadeIn(0.6), 16)).toBeCloseTo(0.6);
  });

  it("crosses over halfway", () => {
    const mid = (FADE_START + FADE_END) / 2;
    expect(opacity(fadeOut(0.4), mid)).toBeCloseTo(0.2);
    expect(opacity(fadeIn(0.6), mid)).toBeCloseTo(0.3);
  });
});

describe("basemap labels", () => {
  const latinAndLocal = ["case", ["has", "name:nonlatin"],
    ["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
    ["coalesce", ["get", "name_en"], ["get", "name"]]];
  const layers = [
    { id: "label_city", type: "symbol", source: "s", layout: { "text-field": latinAndLocal } },
    { id: "highway-name-minor", type: "symbol", source: "s", layout: { "text-field": "{name}" } },
    { id: "road_shield_us", type: "symbol", source: "s", layout: { "text-field": ["to-string", ["get", "ref"]] } },
    { id: "housenumber", type: "symbol", source: "s", layout: { "text-field": "{housenumber}" } },
    { id: "oneway", type: "symbol", source: "s", layout: { "icon-image": "arrow" } },
    { id: "water", type: "fill", source: "s" },
  ] as LayerSpecification[];

  it("replaces only the layers that show names", () => {
    expect(nameLabelLayers(layers)).toEqual(["label_city", "highway-name-minor"]);
  });

  it("prefers the Ukrainian name, then the local one", () => {
    const text = (props: Props) =>
      evaluate(UKRAINIAN_NAME, "layout_symbol", "text-field", props).toString();
    expect(text({ name: "Lviv", "name:uk": "Львів", "name:latin": "Lviv" })).toBe("Львів");
    expect(text({ name: "Шевченка" })).toBe("Шевченка");
  });
});
