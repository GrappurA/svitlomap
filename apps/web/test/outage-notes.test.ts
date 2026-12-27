import type { OutageNotice } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { atPoint, houseNotices, noticeText, offNow } from "../src/app/outage-text.ts";
import { onBuilding, ringsOf } from "../src/features/map/building-shape.ts";
import { readOutages } from "../src/state/outages.ts";

const NOW = new Date("2026-12-26T18:25:00Z"); // Kyiv 20:25
const notice = (over: Partial<OutageNotice>): OutageNotice => ({
  id: "1", kind: "emergency", from: "2026-12-26 18:55", until: "2026-12-27 16:55", confirmed: true,
  points: [[49.2, 28.4]], ...over,
});

describe("the company's own outages", () => {
  it.each([
    [{}, "Аварійне відключення з 18:55, обіцяють увімкнути до 27.12 16:55"],
    [{ until: "2026-12-26 19:01" }, "Аварійне відключення з 18:55, мали ввімкнути до 19:01"],
    [{ until: null, kind: "limits" }, "Аварійні обмеження з 18:55"],
    [{ until: null, kind: "limits", city: "lviv" }, "Графік аварійних відключень з 18:55"],
    [{ until: null, kind: "switching", city: "lviv" }, "Оперативні перемикання з 18:55"],
    [{ kind: "planned", from: "2026-12-28 10:00", until: "2026-12-28 16:00" }, "Планові роботи: 28.12 10:00–16:00"],
    [{ kind: "planned", from: "2026-12-26 22:00", until: "2026-12-26 23:00", confirmed: false },
      "Планові роботи: 22:00–23:00 (ще не підтверджено)"],
  ] as [Partial<OutageNotice>, string][])("says %j", (over, text) => expect(noticeText(notice(over), NOW)).toBe(text));

  const list = [
    notice({ id: "plan", kind: "planned", from: "2026-12-28 10:00", until: "2026-12-28 16:00" }),
    notice({ id: "far", kind: "planned", from: "2026-12-31 10:00", until: "2026-12-31 16:00" }),
    notice({ id: "now" }), notice({ id: "old", from: "2026-12-15 06:00", until: null }),
    notice({ id: "other", points: [[49.3, 28.5]] }),
  ];

  it("a house gets its own, the one on now first", () => {
    const here = houseNotices(list, atPoint({ lat: 49.2, lon: 28.4 }), NOW);
    expect(here.map((one) => [one.id, one.now])).toEqual([["now", true], ["plan", false]]);
    expect(houseNotices(list, atPoint({ lat: 49.2003, lon: 28.4 }), NOW)).toEqual([]);
  });

  it("the map marks each house that is off now once", () => {
    expect(offNow([...list, notice({ id: "again" })], NOW)).toEqual([[49.2, 28.4], [49.3, 28.5]]);
  });

  it("a damaged answer is not used", () => {
    expect(readOutages({ error: "x" })).toBeNull();
    expect(readOutages({ fetchedAt: null, notices: [] })).toEqual({ fetchedAt: null, notices: [] });
  });
});

describe("a point on a building", () => {
  // An L about 110 m long: its centre of mass is in the yard.
  const L = [[[0, 0], [0.001, 0], [0.001, 0.0003], [0.0003, 0.0003], [0.0003, 0.001], [0, 0.001], [0, 0]]];
  const on = onBuilding([ringsOf(L)], { lat: 0.0005, lon: 0.0005 });
  it.each([
    [0.0001, 0.0009, true], // on a wing
    [0.000356, 0.000356, true], // its own position, in the yard
    [0.0005, 0.0005, false], [0.0009, 0.0009, false], // neighbours in the corner
  ])("%f %f: %s", (lat, lon, found) => expect(on({ lat, lon })).toBe(found));
  it("a building cut into pieces is one building", () => {
    const cut = onBuilding([
      ringsOf([[[0, 0], [0.0003, 0], [0.0003, 0.001], [0, 0.001], [0, 0]]]),
      ringsOf([[[0.0003, 0], [0.001, 0], [0.001, 0.0003], [0.0003, 0.0003], [0.0003, 0]]]),
    ], { lat: 0.0005, lon: 0.0005 });
    expect([cut({ lat: 0.000356, lon: 0.000356 }), cut({ lat: 0.0005, lon: 0.0005 })]).toEqual([true, false]);
  });
});
