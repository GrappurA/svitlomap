import { type MapPlace, type ReportFeed, type ScheduleGroups, SUBQUEUES } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { formatDistance, rankNearest } from "../src/features/places/nearest.ts";
import { kyivMoment, openState, parseOpeningHours } from "../src/features/places/opening-hours.ts";

// 2026-12-14 is a Monday; Kyiv is UTC+2 in winter.
const monday = (time: string) => kyivMoment(new Date(`2026-12-14T${time}:00+02:00`));

describe("openState", () => {
  it.each([
    ["24/7", "03:00", "open"],
    ["Mo-Fr 09:00-18:00; Sa,Su 10:00-22:00", "08:59", "closed"],
    ["Mo-Fr 09:00-18:00; Sa,Su 10:00-22:00", "09:00", "open"],
    ["Mo-Fr 09:00-18:00; Sa,Su 10:00-22:00", "18:00", "closed"],
    ["10:00-22:00", "12:00", "open"],
    ["Mo off; Tu-Su 10:00-22:00", "12:00", "closed"],
    ["Sa-Su 12:00-23:00", "13:00", "closed"],
    ["Mo-Su 09:00-14:00,15:00-21:30", "14:30", "closed"],
    ["Mo-Su 11:00-02:00", "01:00", "open"],
    ["Mo-Su 11:00-02:00", "02:00", "closed"],
    ["Su 18:00-03:00", "02:00", "open"],
    ["Mo 18:00-03:00", "02:00", "closed"],
    ["Mo-Su 12:00-00:00", "23:59", "open"],
    ["Su-We 11:00-24:00, Th-Sa 11:00-02:00", "12:00", "open"],
    ["Mo-Tu off, We-Su 12:00-22:00", "13:00", "closed"],
    ["Mo-Su,PH 11:00-19:00", "12:00", "open"],
    ["closed", "12:00", "closed"],
  ])("%s at %s is %s", (hours, time, expected) => {
    expect(openState(hours, monday(time))).toBe(expected);
  });

  it.each([
    "Permanently Closed", "Mo-Fr 10:00+", "sunrise-sunset", "Mo-Fr 09:00-18:00; PH off",
    "Mo-Fr,PH 09:00-18:00", "Dec 25 off", "Mo-Su 10:00-20:00, Su 12:00-18:00",
    "Mo-Fr 10:00-10:00", "Mo-Fr 25:00-26:00", "off; 10:00-12:00", "Mo-Fr", "",
    "Mo[1] 10:00-12:00", "Mo-Fr 09:00-18:00 \"за записом\"",
  ])("does not guess %j", (hours) => {
    expect(parseOpeningHours(hours)).toBeNull();
    expect(openState(hours, monday("12:00"))).toBe("unknown");
  });

  it("treats missing hours as unknown", () => {
    expect(openState(null, monday("12:00"))).toBe("unknown");
  });

  it("takes the day in Kyiv, not in UTC", () => {
    expect(kyivMoment(new Date("2026-12-13T23:30:00Z"))).toEqual({ day: 0, minutes: 90 });
  });
});

const groups = Object.fromEntries(SUBQUEUES.map((key) => [key, []])) as unknown as ScheduleGroups;
groups["2.1"] = [{ from: "12:20", to: "15:00" }];
groups["3.1"] = [{ from: "11:00", to: "15:00" }];

const place = (id: string, lat: number, extra: Partial<MapPlace> = {}): MapPlace => ({
  id, name: id, category: "cafe", lat, lon: 24, openingHours: null, source: "osm",
  subqueues: ["1.1"], generator: false, ...extra,
});

const EMPTY: ReportFeed = { power: [], sockets: [], crowds: [], places: [] };

describe("rankNearest", () => {
  const now = new Date("2026-12-14T12:00:00+02:00");
  const origin = { lat: 49.8, lon: 24 };

  it("orders by status, then distance, and hides closed places", () => {
    const places = [
      place("red", 49.8001, { subqueues: ["3.1"] }),
      place("yellow", 49.8002, { subqueues: ["2.1"] }),
      place("grey", 49.8003, { subqueues: [] }),
      place("far-green", 49.81),
      place("near-green", 49.801, { openingHours: "24/7" }),
      place("closed", 49.8, { openingHours: "Mo-Su 18:00-20:00" }),
    ];
    const result = rankNearest(places, origin, groups, EMPTY, now);
    expect(result.map((item) => item.place.id))
      .toEqual(["near-green", "far-green", "grey", "yellow", "red"]);
    expect(result[0]!.hoursUnknown).toBe(false);
    expect(result[1]!.hoursUnknown).toBe(true);
    expect(rankNearest(places, origin, groups, EMPTY, now, 2)).toHaveLength(2);
  });

  it("formats distances", () => {
    expect(formatDistance(347)).toBe("350 м");
    expect(formatDistance(998)).toBe("1,0 км");
    expect(formatDistance(2345)).toBe("2,3 км");
  });
});
