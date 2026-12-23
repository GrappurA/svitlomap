import { houseKey } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { cleanHouse } from "../src/features/search/house-input.ts";
import { loadHouses } from "../src/features/search/houses-api.ts";

describe("cleanHouse", () => {
  it.each([
    ["5.7", "5/7"], ["5,7", "5/7"], ["5 7", "5/7"], ["5\\7", "5/7"], ["5 , 7", "5/7"], ["1 2 3", "1/2/3"],
    ["9 а", "9 а"], ["1-3", "1-3"], ["1–3", "1-3"], ["12/", "12/"], ["12/3а", "12/3а"], ["57", "57"],
    ["№5", "5"], ["№ 5", "5"], ["буд. 5", "5"], ["Буд.5а", "5а"], ["будинок 12", "12"],
    ["5,", "5"], [" 5. ", "5"], ["5\\", "5"], ["№", ""], [" , ", ""],
  ])("reads «%s» as «%s»", (typed, house) => {
    expect(cleanHouse(typed)).toBe(house);
  });

  it("keeps a letter after a space a letter, and a range a range", () => {
    expect(houseKey(cleanHouse("9 а"))).toBe("9А");
    expect(houseKey(cleanHouse("1 - 3"))).toBe("1-3");
  });
});

describe("loadHouses", () => {
  const reply = (body: string, status = 200): typeof fetch => async () => new Response(body, { status });

  it("tells a street without houses from a failed request", async () => {
    expect(await loadHouses(1, reply("[]"))).toEqual([]);
    expect(await loadHouses(1, reply('["5","5/7"]'))).toEqual(["5", "5/7"]);
    expect(await loadHouses(1, reply("{}", 500))).toBeNull();
    expect(await loadHouses(1, reply("<html>"))).toBeNull();
    expect(await loadHouses(1, reply("{}"))).toBeNull();
    expect(await loadHouses(1, async () => { throw new TypeError("offline"); })).toBeNull();
  });
});
