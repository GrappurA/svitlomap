// Full places in the app: reading the list, the words, and the order in «Де зарядитись».
import {
  type MapPlace, placeReportState, type ReportFeed, type ScheduleGroups, SUBQUEUES,
} from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { seatsNote, placeStatusLabel } from "../src/app/report-text.ts";
import { rankNearest } from "../src/features/places/nearest.ts";
import { parseFeed } from "../src/state/report-feed.ts";

const now = new Date("2026-12-14T12:00:00+02:00");
const at = new Date(now.getTime() - 12 * 60_000).toISOString();
const groups = Object.fromEntries(SUBQUEUES.map((key) => [key, []])) as unknown as ScheduleGroups;
groups["3.1"] = [{ from: "11:00", to: "15:00" }];

const here = { lat: 49.8, lon: 24 };
const place = (id: string, lat: number, extra: Partial<MapPlace> = {}): MapPlace => ({
  id, name: id, category: "cafe", lat, lon: 24, openingHours: null, source: "osm",
  subqueues: ["1.1"], generator: false, ...extra,
});
const EMPTY: ReportFeed = { power: [], sockets: [], crowds: [], places: [] };
const full = (...ids: string[]): ReportFeed =>
  ({ ...EMPTY, crowds: ids.map((placeId) => ({ placeId, value: "off" as const, at })) });
const free1: ReportFeed = { ...EMPTY, crowds: [{ placeId: "a", value: "on", at }] };

describe("parseFeed: crowds", () => {
  it("reads them and drops damaged ones", () => {
    const good = { placeId: "a", value: "off", at };
    expect(parseFeed({ power: [], crowds: [good, { ...good, value: "no" }, 5] })!.crowds)
      .toEqual([good]);
  });

  it("takes an answer without the list as empty", () => {
    expect(parseFeed({ power: [], sockets: [], places: [] })!.crowds).toEqual([]);
  });
});

describe("seatsNote", () => {
  it("adds words only while a report lasts, and leaves the status words alone", () => {
    const plain = placeReportState(place("a", 49.8), groups, EMPTY, now);
    const marked = placeReportState(place("a", 49.8), groups, full("a"), now);
    expect(seatsNote(plain, now)).toBeNull();
    expect(seatsNote(marked, now)).toBe("немає місць, 12 хв тому");
    const free = placeReportState(place("a", 49.8), groups, free1, now);
    expect(seatsNote(free, now)).toBe("є місця, 12 хв тому");
    for (const one of [marked, free]) expect(placeStatusLabel(one)).toBe(placeStatusLabel(plain));
  });
});

describe("rankNearest with full places", () => {
  const places = [
    place("near", 49.801), place("middle", 49.802), place("far", 49.803),
    place("red", 49.8005, { subqueues: ["3.1"] }),
  ];
  const ids = (feed: ReportFeed, limit?: number) =>
    rankNearest(places, here, groups, feed, now, limit).map((item) => item.place.id);

  it("puts a full place below the others of its colour, not below other colours", () => {
    expect(ids(EMPTY)).toEqual(["near", "middle", "far", "red"]);
    expect(ids(full("near"))).toEqual(["middle", "far", "near", "red"]);
    const free = { ...EMPTY, crowds: [{ placeId: "far", value: "on" as const, at }] };
    expect(ids(free)).toEqual(ids(EMPTY)); // «є місця» does not move a place up
  });

  it("keeps full places in distance order among themselves", () => {
    expect(ids(full("middle", "near"))).toEqual(["far", "near", "middle", "red"]);
  });

  it("chooses the nearest first, so a full place is not pushed off the list", () => {
    expect(ids(full("near"), 2)).toEqual(["middle", "near"]);
  });
});
