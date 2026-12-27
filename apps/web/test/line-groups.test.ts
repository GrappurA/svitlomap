// «Мої місця» by city (docs/places-by-city-plan.md).
import { activeCities } from "@svitlomap/shared";
import { expect, it } from "vitest";
import { groupLines } from "../src/features/lines/line-groups.ts";
import type { SavedLine } from "../src/features/lines/line-model.ts";

const CITIES = activeCities(false); // Львів, Вінниця, Івано-Франківськ
const line = (id: string, city?: string): SavedLine =>
  ({ id, name: id, label: "x", subqueues: ["1.1"], ...(city ? { city } : {}) });
const shape = (lines: SavedLine[], open: string) =>
  groupLines(lines, open, CITIES).map((group) =>
    [group.name, group.canOpen, group.lines.map(({ id }) => id).join("")]);

it("puts the open city first and the others in the app's order, lines in the order of saving", () => {
  const lines = [line("a", "ivano-frankivsk"), line("b", "lviv"), line("c", "vinnytsia"), line("d", "lviv")];
  expect(shape(lines, "vinnytsia")).toEqual([
    ["Вінниця", false, "c"], ["Львів", true, "bd"], ["Івано-Франківськ", true, "a"],
  ]);
});

it("gives one group for one city, and none for an open city without lines", () => {
  expect(shape([line("a", "lviv"), line("b", "lviv")], "lviv")).toEqual([["Львів", false, "ab"]]);
  expect(shape([line("a", "lviv")], "vinnytsia")).toEqual([["Львів", true, "a"]]);
  expect(shape([], "lviv")).toEqual([]);
});

it("counts a line without a city as Lviv's", () => {
  expect(shape([line("a"), line("b", "lviv")], "lviv")).toEqual([["Львів", false, "ab"]]);
});

it("keeps lines of hidden and unknown cities, last and without the button", () => {
  const lines = [line("a", "gone"), line("b", "poltava"), line("c", "vinnytsia"), line("d", "lviv")];
  expect(shape(lines, "lviv")).toEqual([
    ["Львів", false, "d"], ["Вінниця", true, "c"], ["Інше місто", false, "a"], ["Полтава", false, "b"],
  ]);
});
