import { type ScheduleGroups, SUBQUEUES } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { addLine, nextOutage, parseLines, removeLine } from "../src/features/lines/line-model.ts";

const good = { id: "a", name: "Дім", label: "x", subqueues: ["1.1"] };

describe("parseLines", () => {
  it.each([null, "", "{", "{}", "null", "5"])("reads %j as no lines", (text) => {
    expect(parseLines(text)).toEqual([]);
  });

  it("drops damaged entries and keeps good ones", () => {
    const text = JSON.stringify([
      good, null, 3, { ...good, id: "b", subqueues: ["9.9"] },
      { ...good, id: "c", subqueues: ["1.1", "bad"] }, { ...good, id: "d", subqueues: [] },
      { ...good, id: "e", name: " " }, { ...good, id: 5 },
    ]);
    expect(parseLines(text)).toEqual([good]);
  });
});

describe("addLine and removeLine", () => {
  it("adds a named line and removes it", () => {
    const lines = addLine([], { name: " Робота ", label: "", subqueues: ["2.1"] }, "z");
    expect(lines).toEqual([{ id: "z", name: "Робота", label: "", subqueues: ["2.1"] }]);
    expect(removeLine(lines, "z")).toEqual([]);
    expect(addLine([], { name: " ", label: "", subqueues: ["2.1"] }, "y")).toEqual([]);
  });
});

describe("nextOutage", () => {
  const groups = Object.fromEntries(SUBQUEUES.map((k) => [k, []])) as unknown as ScheduleGroups;
  groups["1.1"] = [{ from: "10:00", to: "13:00" }, { from: "18:00", to: "20:00" }];
  groups["1.2"] = [{ from: "13:00", to: "14:00" }, { from: "17:00", to: "19:00" }];
  groups["2.1"] = null;
  const now = new Date("2026-12-14T11:00:00+02:00");

  it("skips what joins the outage going on, across subqueues", () => {
    expect(nextOutage(["1.1"], groups, now)).toEqual({ from: "18:00", to: "20:00" });
    expect(nextOutage(["1.1", "1.2"], groups, now)).toEqual({ from: "17:00", to: "20:00" });
    expect(nextOutage(["3.1"], groups, now)).toBeNull();
  });

  it("is unknown when any schedule is", () => {
    expect(nextOutage(["1.1", "2.1"], groups, now)).toBe("unknown");
    expect(nextOutage(["1.1"], null, now)).toBe("unknown");
  });
});
