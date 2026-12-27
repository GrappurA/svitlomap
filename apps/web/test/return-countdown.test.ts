// The countdown to the scheduled return on saved lines and building popups.
import {
  type PowerReport, type ReportFeed, type ScheduleGroups, SUBQUEUES,
} from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { duration, returnCountdown } from "../src/app/return-countdown.ts";
import { buildingRows } from "../src/features/map/building-status.ts";

const at = (time: string) => new Date(`2026-12-14T${time}+02:00`);
const now = at("14:40:00");
const off = (until: string | null) => ({ status: "red", until }) as const;

describe("duration", () => {
  it("leaves out empty parts", () => {
    expect([1, 59, 60, 80, 120].map(duration))
      .toEqual(["1 хв", "59 хв", "1 год", "1 год 20 хв", "2 год"]);
  });
});

describe("returnCountdown", () => {
  it("counts down to the scheduled return in Kyiv time", () => {
    expect(returnCountdown(off("16:00"), now)).toEqual({
      label: "без світла", text: "Світло очікується о 16:00 (через 1 год 20 хв)",
    });
    expect(returnCountdown(off("16:00"), at("15:59:30"))?.text)
      .toBe("Світло очікується о 16:00 (через 1 хв)");
  });

  it("shows the real end of an outage that goes on after midnight", () => {
    const late = at("23:00:00");
    expect(returnCountdown(off("24:00"), late, [{ from: "00:00", to: "03:00" }])?.text)
      .toBe("Світло очікується о 03:00 завтра (через 4 год)");
    // Tomorrow's first outage starts later: the power is back at midnight.
    expect(returnCountdown(off("24:00"), late, [{ from: "08:00", to: "12:00" }])?.text)
      .toBe("Світло очікується опівночі (через 1 год)");
    expect(returnCountdown(off("24:00"), late, [])?.text)
      .toBe("Світло очікується опівночі (через 1 год)");
    // Unknown tomorrow, or an outage not ending at midnight: as before.
    expect(returnCountdown(off("24:00"), late, null)?.text).toContain("далі невідомо");
    expect(returnCountdown(off("16:00"), now, [{ from: "00:00", to: "03:00" }])?.text)
      .toBe("Світло очікується о 16:00 (через 1 год 20 хв)");
  });

  it("reads 24:00 as midnight", () => {
    expect(returnCountdown(off("24:00"), at("23:00:00"))?.text)
      .toBe("Світло очікується опівночі (через 1 год), далі невідомо");
  });

  it("stops at the return time", () => {
    expect(returnCountdown(off("16:00"), at("16:00:00"))).toBeNull();
  });

  it("says nothing unless the schedule has the power off", () => {
    expect(returnCountdown(off(null), now)).toBeNull();
    expect(returnCountdown({ status: "green", until: "18:00" }, now)).toBeNull();
    expect(returnCountdown({ status: "yellow", until: "15:00" }, now)).toBeNull();
    expect(returnCountdown({ status: "grey", until: null }, now)).toBeNull();
  });
});

describe("building popup rows", () => {
  const groups = Object.fromEntries(SUBQUEUES.map((key) => [key, []])) as unknown as ScheduleGroups;
  groups["3.1"] = [{ from: "11:00", to: "16:00" }];
  const building = { id: 1, lat: 49.8, lon: 24, subqueues: ["3.1" as const] };
  const report = (device: number): PowerReport => ({
    subqueue: "3.1", buildingId: 1, lat: 49.8, lon: 24, value: "off", device,
    at: new Date(now.getTime() - device * 60_000).toISOString(),
  });
  const rows = (power: PowerReport[]) => {
    const feed: ReportFeed = { power, sockets: [], crowds: [], places: [] };
    return buildingRows(building, groups, feed, now);
  };

  it("show the time once, in the countdown", () => {
    expect(rows([])[0]).toMatchObject({
      label: "без світла", countdown: "Світло очікується о 16:00 (через 1 год 20 хв)",
    });
  });

  it("have no countdown when confirmed reports set the status", () => {
    expect(rows([report(1), report(2)])[0])
      .toMatchObject({ label: "світла немає", countdown: null });
  });
});
