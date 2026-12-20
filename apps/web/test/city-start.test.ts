import { activeCities } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { testCityParam } from "../src/city-data/test-city.ts";
import { cityTag, lineCity } from "../src/features/lines/line-city.ts";
import { parseLines } from "../src/features/lines/line-model.ts";
import { cityFromPath, planStart, switchTarget } from "../src/features/city/start-city.ts";
import { type CityChoice, parseChoice } from "../src/state/city-choice.ts";

const ONE = activeCities(false).slice(0, 1);
const TWO = activeCities(true);
const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;
const LVIV = { lat: 49.84, lon: 24.03 };
const KYIV = { lat: 50.45, lon: 30.52 };
const SEA = { lat: 40, lon: 0 };
const fixAt = (point: { lat: number; lon: number }, ageMs: number) => ({ ...point, at: NOW - ageMs });
const plan = (over: Partial<Parameters<typeof planStart>[0]> = {}) =>
  planStart({ link: null, choice: null, active: TWO, fix: null, now: NOW, ...over });
const choice = (over: Partial<CityChoice> = {}): CityChoice =>
  ({ city: "lviv", by: "hand", locationOk: true, ...over });

describe("planStart", () => {
  it("with one city opens it as today: no ask, no check, nothing saved", () => {
    expect(plan({ active: ONE })).toEqual({ city: "lviv", save: null, next: "none" });
    expect(plan({ active: ONE, choice: choice({ city: "test", by: "auto" }), link: "test" }))
      .toEqual({ city: "lviv", save: null, next: "none" });
  });

  it("a /<city> link opens that city as a hand choice and keeps the location flag", () => {
    expect(plan({ link: "test", choice: choice({ locationOk: false }) })).toEqual({
      city: "test", next: "none", save: { city: "test", by: "hand", locationOk: false },
    });
    expect(plan({ link: "test" }).save).toEqual({ city: "test", by: "hand", locationOk: true });
  });

  it("a link to a city that does not count is ignored", () => {
    expect(plan({ link: "nowhere" }).next).toBe("ask");
  });

  it("the saved city opens at once; only an automatic one with a working location checks", () => {
    expect(plan({ choice: choice({ city: "test", by: "auto" }) }))
      .toEqual({ city: "test", save: null, next: "check" });
    expect(plan({ choice: choice({ city: "test", by: "hand" }) }).next).toBe("none");
    expect(plan({ choice: choice({ by: "auto", locationOk: false }) }).next).toBe("none");
  });

  it("a first open with a fix under a day decides without asking", () => {
    expect(plan({ fix: fixAt(KYIV, 23 * HOUR) })).toEqual({
      city: "test", next: "none", save: { city: "test", by: "auto", locationOk: true },
    });
  });

  it("a fix outside all areas opens the picker, nothing saved", () => {
    expect(plan({ fix: fixAt(SEA, HOUR) })).toEqual({ city: "lviv", save: null, next: "picker" });
  });

  it("an old fix, none, or one from the future asks softly", () => {
    expect(plan({ fix: fixAt(LVIV, 25 * HOUR) }).next).toBe("ask");
    expect(plan({ fix: fixAt(LVIV, -HOUR) }).next).toBe("ask");
    expect(plan().next).toBe("ask");
  });

  it("never asks again after a refusal: the picker opens instead", () => {
    expect(plan({ choice: choice({ city: "gone", locationOk: false }) }).next).toBe("picker");
  });

  it("a saved city that no longer counts is a first open", () => {
    expect(plan({ choice: choice({ city: "test", by: "auto" }), active: ONE }).city).toBe("lviv");
    expect(plan({ choice: choice({ city: "gone" }), fix: fixAt(KYIV, HOUR) }).city).toBe("test");
  });
});

describe("switchTarget", () => {
  it("names another city the phone is in", () => {
    expect(switchTarget("lviv", KYIV, TWO)).toBe("test");
  });
  it("is null in the open city, outside every area, or when the city does not count", () => {
    expect(switchTarget("lviv", LVIV, TWO)).toBeNull();
    expect(switchTarget("lviv", SEA, TWO)).toBeNull();
    expect(switchTarget("lviv", KYIV, ONE)).toBeNull();
  });
});

describe("cityFromPath", () => {
  it("reads /<city> for a city that counts", () => {
    expect(cityFromPath("/test", TWO)).toBe("test");
    expect(cityFromPath("/lviv/", TWO)).toBe("lviv");
  });
  it("ignores other paths and cities that do not count", () => {
    expect(cityFromPath("/", TWO)).toBeNull();
    expect(cityFromPath("/install", TWO)).toBeNull();
    expect(cityFromPath("/test", ONE)).toBeNull();
    expect(cityFromPath("/lviv/x", TWO)).toBeNull();
  });
});

describe("the saved choice", () => {
  it("round-trips and rejects damage", () => {
    expect(parseChoice(JSON.stringify(choice({ by: "auto" })))).toEqual(choice({ by: "auto" }));
    expect(parseChoice(null)).toBeNull();
    expect(parseChoice("{")).toBeNull();
    expect(parseChoice('{"city":"lviv","by":"robot"}')).toBeNull();
    expect(parseChoice('{"city":"","by":"hand"}')).toBeNull();
  });
  it("a missing flag means the location worked", () => {
    expect(parseChoice('{"city":"lviv","by":"auto"}')?.locationOk).toBe(true);
  });
});

describe("the test switch", () => {
  it("reads ?testcity=1 and 0, nothing else", () => {
    expect(testCityParam("?testcity=1")).toBe(true);
    expect(testCityParam("?a=1&testcity=0")).toBe(false);
    expect(testCityParam("?testcity=2")).toBeNull();
    expect(testCityParam("")).toBeNull();
  });
});

describe("a line's city", () => {
  const base = { id: "a", name: "Дім", label: "x", subqueues: ["1.1"] };
  it("is kept on a line, and a line without one is Lviv's", () => {
    const [a, b] = parseLines(JSON.stringify([{ ...base, city: "test" }, { ...base, id: "b" }]));
    expect(a!.city).toBe("test");
    expect(b).not.toHaveProperty("city");
    expect(lineCity(b!)).toBe("lviv");
  });
  it("has no tag while one city counts; with two it names the city and flags another one", () => {
    expect(cityTag({}, "lviv", ONE)).toBeNull();
    expect(cityTag({}, "lviv", TWO)).toEqual({ name: "Львів", other: false, id: "lviv" });
    expect(cityTag({ city: "test" }, "lviv", TWO)).toEqual({ name: "Тест", other: true, id: "test" });
    expect(cityTag({ city: "gone" }, "lviv", TWO)).toBeNull();
  });
});
