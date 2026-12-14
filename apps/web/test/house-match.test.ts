import { describe, expect, it } from "vitest";
import { matchHouses } from "../src/features/search/house-match.ts";

const HOUSES = ["50", "5-Б", "12", "5", "5/1", "5-А", "51", "7"];

describe("matchHouses", () => {
  it("puts the same number with letters first, then longer numbers", () => {
    expect(matchHouses(HOUSES, "5")).toEqual(["5", "5-А", "5-Б", "5/1", "50", "51"]);
  });

  it("narrows by letter, ignoring case, dashes and Latin lookalikes", () => {
    expect(matchHouses(HOUSES, "5а")).toEqual(["5-А"]);
    expect(matchHouses(HOUSES, "5-a")).toEqual(["5-А"]);
  });

  it("suggests nothing for an empty or unmatched entry", () => {
    expect(matchHouses(HOUSES, " ")).toEqual([]);
    expect(matchHouses(HOUSES, "9")).toEqual([]);
  });
});
