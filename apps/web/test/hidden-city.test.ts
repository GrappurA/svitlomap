// A city that is not live must stay out of everything an ordinary user sees,
// and appear on a phone with `?testcity=1`.
import {
  activeCities, citiesByDistance, cityById, cityForPoint, DATA_CITIES,
} from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aboutLines } from "../src/features/about/about-cities.ts";
import { cityFromPath, planStart, switchTarget } from "../src/features/city/start-city.ts";
import { groupLines } from "../src/features/lines/line-groups.ts";

const HIDDEN = [
  { id: "poltava", company: "Полтаваобленерго", area: "Полтави" },
  { id: "chernivtsi", company: "Чернівціобленерго", area: "Чернівців" },
];
const PLAIN = activeCities(false);
const TESTING = activeCities(true);
const ids = (cities: readonly { id: string }[]) => cities.map((city) => city.id);

afterEach(() => vi.unstubAllGlobals());

it("the hidden cities with data are the ones checked here", () => {
  expect(ids(DATA_CITIES.filter((city) => !city.live))).toEqual(HIDDEN.map((city) => city.id));
});

describe.each(HIDDEN)("$id, hidden", ({ id, company, area }) => {
  const point = cityById(id)!.center;

  describe("for an ordinary user", () => {
    it("is in no list, picker included", () => {
      expect(cityById(id)!.live).toBe(false);
      expect(ids(PLAIN)).not.toContain(id);
      expect(ids(citiesByDistance(point, PLAIN))).not.toContain(id);
    });

    it("is never chosen by the phone's place", () => {
      expect(cityForPoint(point, PLAIN)).toBeNull();
      expect(switchTarget("lviv", point, PLAIN)).toBeNull();
      const first = planStart({
        link: null, choice: null, active: PLAIN, fix: { ...point, at: 1000 }, now: 2000,
      });
      expect(first).toEqual({ city: "lviv", save: null, next: "picker" });
    });

    it("is not opened by its link or a saved choice, nor from a saved line", () => {
      expect(cityFromPath(`/${id}`, PLAIN)).toBeNull();
      const saved = { city: id, by: "hand" as const, locationOk: true };
      expect(planStart({ link: null, choice: saved, active: PLAIN, fix: null, now: 0 }).city)
        .not.toBe(id);
      const line = { id: "a", name: "Дім", label: "x", subqueues: ["1.1" as const], city: id };
      expect(groupLines([line], "lviv", PLAIN)).toMatchObject([{ id, canOpen: false }]);
    });
  });

  describe("with ?testcity=1", () => {
    it("is listed, found by place and opened by its link", () => {
      expect(ids(TESTING)).toContain(id);
      expect(cityForPoint(point, TESTING)?.id).toBe(id);
      expect(cityFromPath(`/${id}`, TESTING)).toBe(id);
      expect(cityFromPath(`/${id}/`, TESTING)).toBe(id);
    });

    async function start(search: string) {
      vi.resetModules();
      const kept = new Map<string, string>();
      vi.stubGlobal("localStorage", {
        getItem: (key: string) => kept.get(key) ?? null,
        setItem: (key: string, value: string) => void kept.set(key, value),
        removeItem: (key: string) => void kept.delete(key),
      });
      vi.stubGlobal("location", { pathname: `/${id}`, search });
      const { bootCity } = await import("../src/features/city/city-boot.ts");
      const { areaNames, openSources } = await import("../src/city-data/city-texts.ts");
      return { city: bootCity(), areas: areaNames(), sources: openSources() };
    }

    it("the real start opens it only with the switch", async () => {
      const plain = await start("");
      expect(plain.city).toBe("lviv");
      expect(plain.areas).not.toContain(area);

      const testing = await start("?testcity=1");
      expect(testing.city).toBe(id);
      expect(testing.areas).toContain(area);
      expect(testing.sources).toMatchObject({ hours: "Світлобот", addresses: company });
    });
  });

  it("has About lines naming Світлобот and its company, with no link", () => {
    const pieces = aboutLines(id).flat();
    expect(pieces.every((piece) => typeof piece === "string")).toBe(true);
    const text = pieces.join(" ");
    expect(text).toContain("Графіки: Світлобот.");
    expect(text).toContain(`«${company}»`);
    expect(text).not.toContain("Львівської");
    // Only Чернівці uses its city's register, whose licence asks for the credit.
    const register = "«Адресного реєстру» Чернівецької міської ради (CC BY)";
    expect(text.includes(register)).toBe(id === "chernivtsi");
    expect(text.includes("CC BY")).toBe(id === "chernivtsi");
    expect(text).not.toContain("поки сірі");
  });
});
