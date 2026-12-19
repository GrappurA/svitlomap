import { describe, expect, it } from "vitest";
import {
  activeCities, CITIES, citiesByDistance, cityById, cityForPoint, inServiceArea, SERVICE_AREAS,
} from "../src/index.ts";

const LVIV = { lat: 49.84, lon: 24.03 };
const OBROSHYNE = { lat: 49.785, lon: 23.86 };
const KYIV = { lat: 50.45, lon: 30.52 };
const SEA = { lat: 40, lon: 0 };

describe("the city list", () => {
  it("builds the service areas from the live cities only", () => {
    expect(SERVICE_AREAS).toEqual(cityById("lviv")!.areas);
    expect(inServiceArea(KYIV)).toBe(false); // the test city is not a place to add places to
    expect(inServiceArea(OBROSHYNE)).toBe(true);
  });

  it("counts the test city only when it is switched on", () => {
    expect(activeCities(false).map((city) => city.id)).toEqual(["lviv"]);
    expect(activeCities(true).map((city) => city.id)).toEqual(["lviv", "test"]);
    expect(CITIES.find((city) => city.id === "test")!.live).toBe(false);
  });

  it("gives every city a data set, a name and a name after «Відкрито»", () => {
    for (const city of CITIES) expect([city.dataCity, city.name, city.nameAcc].every(Boolean)).toBe(true);
  });
});

describe("cityForPoint", () => {
  const both = activeCities(true);
  it("finds the city whose area holds the point, Оброшине included", () => {
    expect(cityForPoint(LVIV, both)?.id).toBe("lviv");
    expect(cityForPoint(OBROSHYNE, both)?.id).toBe("lviv");
    expect(cityForPoint(KYIV, both)?.id).toBe("test");
  });
  it("is null outside every area, and the test city is unknown when off", () => {
    expect(cityForPoint(SEA, both)).toBeNull();
    expect(cityForPoint(KYIV, activeCities(false))).toBeNull();
  });
});

describe("citiesByDistance", () => {
  const both = activeCities(true);
  it("puts the nearest centre first", () => {
    expect(citiesByDistance(KYIV, both).map((city) => city.id)).toEqual(["test", "lviv"]);
    expect(citiesByDistance(LVIV, both).map((city) => city.id)).toEqual(["lviv", "test"]);
  });
  it("keeps the list's order without a point", () => {
    expect(citiesByDistance(null, both).map((city) => city.id)).toEqual(["lviv", "test"]);
  });
});
