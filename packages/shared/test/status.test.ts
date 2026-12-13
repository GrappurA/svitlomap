import { describe, expect, it } from "vitest";
import { matchStreets, outageState, placeState, type ScheduleGroups, SUBQUEUES } from "../src/index.ts";

const at = (time: string) => new Date(`2026-12-13T${time}:00+02:00`);
const outage = [{ from: "14:00", to: "17:00" }];

describe("outageState", () => {
  it.each([
    ["13:29", "green", "14:00"],
    ["13:30", "yellow", "14:00"],
    ["14:00", "red", "17:00"],
    ["17:00", "green", null],
  ])("at %s is %s", (time, status, until) => {
    expect(outageState(outage, at(time))).toEqual({ status, until });
  });

  it("joins touching outages and keeps midnight", () => {
    const outages = [{ from: "22:00", to: "24:00" }, { from: "20:00", to: "22:00" }];
    expect(outageState(outages, at("21:00"))).toEqual({ status: "red", until: "24:00" });
  });

  it("is grey without a schedule", () => {
    expect(outageState(null, at("12:00")).status).toBe("grey");
  });
});

describe("placeState", () => {
  const groups = Object.fromEntries(SUBQUEUES.map((g) => [g, []])) as unknown as ScheduleGroups;
  groups["1.1"] = outage;
  groups["2.1"] = null;

  it("takes the worst subqueue", () => {
    expect(placeState(["1.2", "1.1"], false, groups, at("15:00")).status).toBe("red");
  });

  it("is grey when any subqueue is unknown or there is none", () => {
    expect(placeState(["1.1", "2.1"], false, groups, at("15:00")).status).toBe("grey");
    expect(placeState([], false, groups, at("15:00")).status).toBe("grey");
    expect(placeState(["1.2"], false, null, at("15:00")).status).toBe("grey");
  });

  it("is green with a generator", () => {
    expect(placeState([], true, null, at("15:00")).status).toBe("green");
  });
});

describe("matchStreets", () => {
  const streets = [{ search: "городоцька" }, { search: "крушельницької мар'яна" }];

  it("matches the start of every word", () => {
    expect(matchStreets(streets, "вул. Город")).toEqual([streets[0]]);
    expect(matchStreets(streets, "доцька")).toEqual([]);
    expect(matchStreets(streets, "")).toEqual([]);
  });
});
