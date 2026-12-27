// Schedule pushes over several cities: subqueues keyed by city, days merged.
import type { ScheduleGroups } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { cityKey, mergeCityDays } from "../src/alerts/city-days.ts";

const OFF = [{ from: "08:00", to: "10:00" }];
const groups = (value: unknown) => ({ "1.1": value }) as unknown as ScheduleGroups;

describe("cityKey", () => {
  it("leaves Lviv's subqueues bare and prefixes the others", () => {
    expect(cityKey("lviv", "1.1")).toBe("1.1");
    expect(cityKey("vinnytsia", "1.1")).toBe("vinnytsia:1.1");
  });
});

describe("mergeCityDays", () => {
  it("keeps each city's 1.1 apart", () => {
    const days = mergeCityDays(new Map([
      ["lviv", { today: { date: "d", groups: groups([]) }, tomorrow: null, unpublished: new Set(["1.2"]) }],
      ["vinnytsia", { today: { date: "d", groups: groups(OFF) },
        tomorrow: { date: "e", groups: groups([]) }, unpublished: new Set(["1.2"]) }],
    ]), "d");
    expect(days.today).toEqual({ date: "d", groups: { "1.1": [], "vinnytsia:1.1": OFF } });
    expect(days.tomorrow).toEqual({ date: "e", groups: { "vinnytsia:1.1": [] } });
    expect([...days.unpublished]).toEqual(["1.2", "vinnytsia:1.2"]);
  });

  it("is unknown when no city knows the day", () => {
    const unknown = { today: { date: "d", groups: null }, tomorrow: null, unpublished: new Set<string>() };
    expect(mergeCityDays(new Map([["lviv", unknown], ["vinnytsia", unknown]]), "d"))
      .toEqual({ today: { date: "d", groups: null }, tomorrow: null, unpublished: new Set() });
  });
});
