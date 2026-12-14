import { type ScheduleGroups, SUBQUEUES } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { addLine, parseLines, removeLine } from "../src/features/lines/line-model.ts";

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

