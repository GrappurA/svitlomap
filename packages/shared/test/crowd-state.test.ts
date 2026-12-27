// Free seats at a place: one report is enough, the newest wins, 45 minutes, no effect on power.
import { describe, expect, it } from "vitest";
import {
  crowdState, type CrowdReport, placeReportState, type ReportFeed, REPORT_RULES,
  type ScheduleGroups, SUBQUEUES,
} from "../src/index.ts";

const NOW = new Date("2026-12-27T12:00:00Z");
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const report = (value: "on" | "off", minutes: number, placeId = "a"): CrowdReport =>
  ({ placeId, value, at: ago(minutes) });

const groups = Object.fromEntries(SUBQUEUES.map((s) => [s, []])) as unknown as ScheduleGroups;
const place = { id: "a", lat: 49.84, lon: 24.03, subqueues: ["1.1" as const], generator: false };
const feed = (crowds: CrowdReport[]): ReportFeed =>
  ({ power: [], sockets: [], crowds, places: [] });

describe("crowdState", () => {
  it("takes one report", () => {
    expect(crowdState([report("off", 1)], "a", NOW)?.value).toBe("off");
  });

  it("takes the newest, whatever the order", () => {
    const reports = [report("off", 20), report("on", 5), report("off", 30)];
    expect(crowdState(reports, "a", NOW)?.value).toBe("on");
  });

  it("lasts 45 minutes", () => {
    expect(REPORT_RULES.crowdMaxAgeMs).toBe(45 * 60_000);
    expect(crowdState([report("off", 45)], "a", NOW)).not.toBeNull();
    expect(crowdState([report("off", 46)], "a", NOW)).toBeNull();
  });

  it("ignores other places", () => {
    expect(crowdState([report("off", 1, "b")], "a", NOW)).toBeNull();
  });
});

describe("placeReportState: seats", () => {
  it("marks a place full without changing its status", () => {
    const plain = placeReportState(place, groups, feed([]), NOW);
    const full = placeReportState(place, groups, feed([report("off", 12)]), NOW);
    expect(plain.seats).toBeNull();
    expect(full).toEqual({ ...plain, seats: { value: "off", at: Date.parse(ago(12)) } });
  });

  it("takes a newer «є місця»", () => {
    const reports = feed([report("off", 12), report("on", 2)]);
    expect(placeReportState(place, groups, reports, NOW).seats).toEqual({ value: "on", at: Date.parse(ago(2)) });
  });
});
