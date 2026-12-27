import { describe, expect, it } from "vitest";
import {
  placeReportState, type ReportFeed, reportedState, type ScheduleGroups, SUBQUEUES, unknownState,
} from "../src/index.ts";

const NOW = new Date("2026-12-13T12:00:00Z"); // 14:00 in Kyiv
const AT = new Date(NOW.getTime() - 60_000).toISOString();
const POINT = { lat: 49.84, lon: 24.03 };
const groups = Object.fromEntries(SUBQUEUES.map((s) => [s, []])) as unknown as ScheduleGroups;
const place = { id: "a", ...POINT, subqueues: ["1.1" as const, "1.2" as const], generator: false };

const off = (device: number) => ({
  subqueue: "1.1" as const, buildingId: 1, ...POINT, value: "off" as const, device, at: AT,
});
const feed = (part: Partial<ReportFeed>): ReportFeed =>
  ({ power: [], sockets: [], crowds: [], places: [], ...part });

describe("reportedState", () => {
  it("overrides the schedule only when confirmed", () => {
    expect(reportedState(POINT, "1.1", groups, feed({ power: [off(1)] }), NOW).status)
      .toBe("green");
    expect(reportedState(POINT, "1.1", groups, feed({ power: [off(1), off(2)] }), NOW).status)
      .toBe("red");
  });

  it("can colour a subqueue with an unknown schedule", () => {
    expect(reportedState(POINT, "1.1", null, feed({ power: [off(1), off(2)] }), NOW).status)
      .toBe("red");
  });
});

describe("placeReportState", () => {
  it("takes the worst subqueue", () => {
    const state = placeReportState(place, groups, feed({ power: [off(1), off(2)] }), NOW);
    expect(state.status).toBe("red");
    expect(state.verdicts).toHaveLength(1);
  });

  it("lets a socket report outrank power reports, the schedule and no subqueue", () => {
    const sockets = [{ placeId: "a", value: "on" as const, at: AT }];
    const reports = feed({ power: [off(1), off(2)], sockets });
    expect(placeReportState(place, groups, reports, NOW).status).toBe("green");
    expect(placeReportState({ ...place, subqueues: [] }, null, reports, NOW).status).toBe("green");
  });
});

describe("unknownState", () => {
  it("is grey without enough reports", () => {
    expect(unknownState(1, feed({}), NOW).status).toBe("grey");
  });
});
