import { describe, expect, it } from "vitest";
import cases from "../address-key-cases.json";
import { houseKey, streetKey } from "../src/index.ts";

describe("address keys", () => {
  it.each(cases.streets as [string, string, string[]][])("street %s", (name, type, words) => {
    expect(streetKey(name)).toEqual({ type, words });
  });
  it.each(cases.houses as [string, string][])("house %s", (house, key) => {
    expect(houseKey(house)).toBe(key);
  });
});
