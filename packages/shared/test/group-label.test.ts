import { describe, expect, it } from "vitest";
import { countsGroups, DATA_CITIES, groupNumber, SUBQUEUES, subqueueLabel } from "../src/index.ts";

describe("group labels", () => {
  it("number the twelve subqueues in order, as the import does", () => {
    expect(SUBQUEUES.map(groupNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  it("are for Чернівці only", () => {
    expect(DATA_CITIES.filter(({ id }) => countsGroups(id)).map(({ id }) => id)).toEqual(["chernivtsi"]);
    expect(subqueueLabel("chernivtsi", "4.2")).toBe("8");
    for (const city of ["lviv", "poltava", "test", undefined]) expect(subqueueLabel(city, "4.2")).toBe("4.2");
  });
});
