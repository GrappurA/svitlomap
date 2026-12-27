import {
  type PowerReport, type ReportFeed, type ScheduleGroups, SUBQUEUES,
} from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { buildingRows } from "../src/features/map/building-status.ts";
import { buildingTarget, tappedBuilding } from "../src/features/map/building-target.ts";
import { loneFeatures, loneKey, loneReports } from "../src/features/map/lone-reports.ts";
import { anchorTarget, sideShift } from "../src/features/map/popup-fit.ts";

const NOW = new Date("2026-12-13T12:00:00Z"); // 14:00 in Kyiv
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const HERE = { lat: 49.84, lon: 24.03 };
const north = (metres: number) => ({ lat: HERE.lat + metres / 111_320, lon: HERE.lon });
const groups = Object.fromEntries(SUBQUEUES.map((s) => [s, []])) as unknown as ScheduleGroups;

function report(device: number, value: "on" | "off", part: Partial<PowerReport> = {}): PowerReport {
  return { subqueue: "1.1", buildingId: 1, ...HERE, value, device, at: ago(5), ...part };
}
const feed = (power: PowerReport[]): ReportFeed => ({ power, sockets: [], crowds: [], places: [] });

describe("tappedBuilding", () => {
  const square = (lon: number, lat: number, size: number) => [[
    [lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat],
  ]];

  it("joins the tile pieces of a building into the middle of its box", () => {
    const pieces = [
      { id: 5, properties: { q: '["1.1","2.2"]' }, geometry: { type: "Polygon", coordinates: square(24, 49.8, 0.001) } },
      { id: 5, properties: { q: ["1.1", "2.2"] }, geometry: { type: "Polygon", coordinates: square(24.001, 49.8, 0.001) } },
      { id: 6, properties: {}, geometry: { type: "Polygon", coordinates: square(30, 50, 1) } },
    ];
    const building = tappedBuilding(5, pieces)!;
    expect(building.id).toBe(5);
    expect(building.subqueues).toEqual(["1.1", "2.2"]);
    expect(building.lon).toBeCloseTo(24.001, 9);
    expect(building.lat).toBeCloseTo(49.8005, 9);
    expect(buildingTarget(building)).toEqual({
      type: "building", buildingId: 5, lat: building.lat, lon: building.lon, subqueues: ["1.1", "2.2"],
    });
  });

  it("knows a building with no subqueue, and nothing without a shape", () => {
    const grey = { id: 6, properties: null, geometry: { type: "Polygon", coordinates: square(24, 49.8, 0.001) } };
    expect(tappedBuilding(6, [grey])?.subqueues).toEqual([]);
    expect(tappedBuilding(7, [grey])).toBeNull();
  });
});

describe("buildingRows", () => {
  const building = { id: 1, subqueues: ["1.1" as const, "1.2" as const], ...HERE };

  it("shows one row per subqueue: reports where confirmed, else the schedule", () => {
    const rows = buildingRows(building, groups, feed([report(1, "off"), report(2, "off")]), NOW);
    expect(rows.map((r) => [r.subqueue, r.state.status, r.label])).toEqual([
      ["1.1", "red", "світла немає"],
      ["1.2", "green", "світло є, до кінця доби без відключень"],
    ]);
    expect(rows[0]!.note).toBe("За повідомленнями людей, останнє 5 хв тому");
    expect(rows[1]!.note).toBeNull();
  });

  it("marks a lone report as unconfirmed and a tie as disputed", () => {
    const lone = buildingRows(building, groups, feed([report(1, "off")]), NOW)[0]!;
    expect(lone.state.status).toBe("green");
    expect(lone.note).toBe("Непідтверджено: «немає світла», 5 хв тому");
    const tie = [report(1, "off"), report(2, "off"), report(3, "on"), report(4, "on")];
    expect(buildingRows(building, groups, feed(tie), NOW)[0]!.note).toMatch(/^Спірно/);
  });

  it("needs five people for a building with no subqueue", () => {
    const grey = { id: 9, subqueues: [], ...HERE };
    const on = (n: number) => Array.from({ length: n }, (_, i) =>
      report(i + 1, "on", { subqueue: null, buildingId: 9 }));
    expect(buildingRows(grey, groups, feed(on(4)), NOW)[0]).toMatchObject({
      subqueue: null, label: "невідомо", state: { status: "grey" },
    });
    expect(buildingRows(grey, groups, feed(on(5)), NOW)[0]).toMatchObject({
      label: "світло є", state: { status: "green" },
    });
  });
});

describe("loneReports", () => {
  it("rings a lone report with its own value and time", () => {
    const lone = loneReports(feed([report(1, "off", { at: ago(7) })]), groups, NOW);
    expect(lone).toEqual([{ key: "49.840000,24.030000", ...HERE, value: "off", at: Date.parse(ago(7)) }]);
    expect(loneFeatures(lone).features[0]).toMatchObject({
      geometry: { coordinates: [HERE.lon, HERE.lat] }, properties: { v: "off" },
    });
  });

  it("drops rings once reports confirm or dispute, or age out", () => {
    const near = { ...north(100), buildingId: 2 };
    expect(loneReports(feed([report(1, "off"), report(2, "off", near)]), groups, NOW)).toEqual([]);
    const tie = [report(1, "off"), report(2, "off"), report(3, "on", near), report(4, "on", near)];
    expect(loneReports(feed(tie), groups, NOW)).toEqual([]);
    expect(loneReports(feed([report(1, "on", { at: ago(61) })]), groups, NOW)).toEqual([]);
  });

  it("keeps separate rings for reports too far apart or on other subqueues", () => {
    const far = report(2, "on", { ...north(500), buildingId: 2 });
    const other = report(3, "off", { ...north(50), buildingId: 3, subqueue: "2.1" });
    const lone = loneReports(feed([report(1, "on"), far, other]), groups, NOW);
    expect(lone).toHaveLength(3);
    expect(loneKey(lone)).toBe(loneKey(loneReports(feed([other, far, report(1, "on")]), groups, NOW)));
  });

  it("rings a building with no subqueue until five people agree", () => {
    const grey = (device: number) => report(device, "on", { subqueue: null, buildingId: 9 });
    expect(loneReports(feed([grey(1), grey(2)]), groups, NOW)).toHaveLength(1);
    expect(loneReports(feed([1, 2, 3, 4, 5].map(grey)), groups, NOW)).toEqual([]);
  });

  it("ignores reports made before the last scheduled switch", () => {
    const switched = { ...groups, "1.1": [{ from: "13:58", to: "16:00" }] } as ScheduleGroups;
    expect(loneReports(feed([report(1, "on")]), switched, NOW)).toEqual([]);
  });
});

describe("anchorTarget", () => {
  it("hangs a popup too tall for the space from the top, not off the bottom", () => {
    expect(anchorTarget(640, 420, 10, 249, 650)).toBe(249);
    expect(anchorTarget(249, 420, 10, 249, 650)).toBeNull(); // already there: no endless moving
    expect(anchorTarget(400, 391, 10, 249, 650)).toBe(650); // just fits above
  });

  // Visible band from 150 to 720; the popup is 300 tall with a 10 px offset.
  it("leaves a popup that fits above or below alone", () => {
    expect(anchorTarget(500, 300, 10, 150, 720)).toBeNull();
    expect(anchorTarget(200, 300, 10, 150, 720)).toBeNull();
  });

  it("moves the point down so the popup fits above it", () => {
    expect(anchorTarget(440, 300, 10, 150, 720)).toBe(468);
  });

  it("never moves the point below the visible band", () => {
    expect(anchorTarget(300, 555, 10, 150, 720)).toBe(720);
  });
});

describe("sideShift", () => {
  it("moves the map so a popup cut at a side comes back in", () => {
    expect(sideShift(20, 290, 375)).toBe(0);
    expect(sideShift(-19, 251, 375)).toBe(-27);
    expect(sideShift(120, 390, 375)).toBe(23);
    expect(sideShift(-10, 400, 375)).toBe(-18);
  });
});
