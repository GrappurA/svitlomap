// A city that is not live (Івано-Франківськ) must stay out of everything an ordinary user sees,
// and appear on a phone with `?testcity=1`.
import { activeCities, citiesByDistance, cityById, cityForPoint } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aboutLines } from "../src/features/about/about-cities.ts";
import { cityFromPath, planStart, switchTarget } from "../src/features/city/start-city.ts";
import { cityTag } from "../src/features/lines/line-city.ts";

const ID = "ivano-frankivsk";
const POINT = cityById(ID)!.center;
const PLAIN = activeCities(false);
const TESTING = activeCities(true);
const ids = (cities: readonly { id: string }[]) => cities.map((city) => city.id);

afterEach(() => vi.unstubAllGlobals());

describe("a hidden city for an ordinary user", () => {
  it("is in no list, picker included", () => {
    expect(cityById(ID)!.live).toBe(false);
    expect(ids(PLAIN)).not.toContain(ID);
    expect(ids(citiesByDistance(POINT, PLAIN))).not.toContain(ID);
  });

  it("is never chosen by the phone's place", () => {
    expect(cityForPoint(POINT, PLAIN)).toBeNull();
    expect(switchTarget("lviv", POINT, PLAIN)).toBeNull();
    const first = planStart({
      link: null, choice: null, active: PLAIN, fix: { ...POINT, at: 1000 }, now: 2000,
    });
    expect(first).toEqual({ city: "lviv", save: null, next: "picker" });
  });

  it("is not opened by its link or a saved choice, and names no saved line", () => {
    expect(cityFromPath(`/${ID}`, PLAIN)).toBeNull();
    const saved = { city: ID, by: "hand" as const, locationOk: true };
    expect(planStart({ link: null, choice: saved, active: PLAIN, fix: null, now: 0 }).city)
      .not.toBe(ID);
    expect(cityTag({ city: ID }, "lviv", PLAIN)).toBeNull();
  });
});

describe("a hidden city with ?testcity=1", () => {
  it("is listed, found by place and opened by its link", () => {
    expect(ids(TESTING)).toContain(ID);
    expect(cityForPoint(POINT, TESTING)?.id).toBe(ID);
    expect(cityFromPath(`/${ID}`, TESTING)).toBe(ID);
    expect(cityFromPath(`/${ID}/`, TESTING)).toBe(ID);
  });

  async function start(search: string) {
    vi.resetModules();
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
      removeItem: (key: string) => void kept.delete(key),
    });
    vi.stubGlobal("location", { pathname: `/${ID}`, search });
    const { bootCity } = await import("../src/features/city/city-boot.ts");
    const { areaNames, openSources } = await import("../src/city-data/city-texts.ts");
    return { city: bootCity(), areas: areaNames(), sources: openSources() };
  }

  it("the real start opens it only with the switch", async () => {
    const plain = await start("");
    expect(plain.city).toBe("lviv");
    expect(plain.areas).not.toContain("Івано-Франківська");

    const testing = await start("?testcity=1");
    expect(testing.city).toBe(ID);
    expect(testing.areas).toContain("Івано-Франківська");
    expect(testing.sources).toMatchObject({ hours: "Світлобот", addresses: "Прикарпаттяобленерго" });
  });
});

describe("its About lines", () => {
  const text = aboutLines(ID).flat().map((piece) => (typeof piece === "string" ? piece : piece.text))
    .join(" ");

  it("name Світлобот and Прикарпаттяобленерго, with no link and no grey-buildings line", () => {
    expect(text).toContain("Графіки: Світлобот.");
    expect(text).toContain("«Прикарпаттяобленерго»");
    expect(text).not.toContain("сірі");
    expect(text).not.toContain("CC BY");
    expect(aboutLines(ID).flat().every((piece) => typeof piece === "string")).toBe(true);
  });
});
