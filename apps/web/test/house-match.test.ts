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

  it.each(["9а", "9-а", "9 А", "9a", " 9-A "])("reads «%s» as 9-А", (typed) => {
    expect(matchHouses(["9", "9-А", "9-Б"], typed)).toEqual(["9-А"]);
  });

  it("takes a part of a number with a slash", () => {
    const houses = ["12", "12/3", "12/3А", "12-А/2", "123"];
    expect(matchHouses(houses, "12/")).toEqual(["12/3", "12/3А"]);
    expect(matchHouses(houses, "12 / 3")).toEqual(["12/3", "12/3А"]);
    expect(matchHouses(houses, "12а/2")).toEqual(["12-А/2"]);
    expect(matchHouses(houses, "12")).toEqual(["12", "12-А/2", "12/3", "12/3А", "123"]);
  });

  it("reads two numbers with a dot, comma, space or backslash as a slash", () => {
    for (const typed of ["5.7", "5,7", "5 7", "5\\7"]) {
      expect(matchHouses(["5/7", "57"], typed)).toEqual(["5/7"]);
    }
    expect(matchHouses(["5/7", "57"], "57")).toEqual(["57"]);
  });

  it.each(["№5", "№ 5", "буд. 5", "будинок 5", "5,", "5."])("drops the marks of «%s»", (typed) => {
    expect(matchHouses(["5", "7"], typed)).toEqual(["5"]);
  });

  it("suggests nothing for an empty or unmatched entry", () => {
    expect(matchHouses(HOUSES, " ")).toEqual([]);
    expect(matchHouses(HOUSES, "9")).toEqual([]);
  });
});
