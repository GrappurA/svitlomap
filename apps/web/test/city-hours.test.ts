// Feature 3 in the app: each city's schedule kept apart, lines read their own city, About lines per city.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aboutLines } from "../src/features/about/about-cities.ts";
import { lineHours } from "../src/features/lines/line-hours.ts";
import { readLastHours, rememberHours } from "../src/state/last-hours-store.ts";
import { cityStorageKey, readSchedule, writeSchedule } from "../src/state/schedule-store.ts";

const answer = (date: string, offFrom: string) => ({
  date, groups: { "1.1": [{ from: offFrom, to: "10:00" }] }, sourceUpdatedAt: null,
  fetchedAt: `${date}T08:00:00Z`, tomorrow: null,
}) as any;

/** A plain in-memory localStorage (the tests run in Node). */
function memoryStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
    clear: () => items.clear(),
  };
}

describe("schedules on the phone per city", () => {
  beforeEach(() => vi.stubGlobal("localStorage", memoryStorage()));
  it("keeps Lviv's old key and gives other cities their own", () => {
    expect(cityStorageKey("svitlomap.schedule", "lviv")).toBe("svitlomap.schedule");
    expect(cityStorageKey("svitlomap.schedule", "vinnytsia")).toBe("svitlomap.schedule.vinnytsia");
  });
  it("never lets one city's copy replace the other's", () => {
    writeSchedule(answer("2026-12-19", "08:00"));
    writeSchedule(answer("2026-12-19", "06:00"), "vinnytsia");
    expect(readSchedule()!.groups!["1.1"]).toEqual([{ from: "08:00", to: "10:00" }]);
    expect(readSchedule("vinnytsia")!.groups!["1.1"]).toEqual([{ from: "06:00", to: "10:00" }]);
    rememberHours(answer("2026-12-19", "06:00"), "vinnytsia");
    expect(readLastHours()).toBeNull();
    expect(readLastHours("vinnytsia")!.groups["1.1"]).toEqual([{ from: "06:00", to: "10:00" }]);
  });
});

describe("lineHours", () => {
  const open = { groups: { "1.1": [] } as any, hoursDate: null, tomorrow: null };
  const vinnytsia = { groups: { "1.1": [{ from: "06:00", to: "10:00" }] }, hoursDate: null, tomorrow: null };
  const schedules = { lviv: open, vinnytsia } as any;
  it("reads the line's own city, an old line Lviv's, the test city Lviv's", () => {
    expect(lineHours({ city: "vinnytsia" }, schedules, open).groups).toBe(vinnytsia.groups);
    expect(lineHours({}, schedules, open).groups).toBe(open.groups);
    expect(lineHours({ city: "test" }, schedules, open).groups).toBe(open.groups);
  });
});

describe("aboutLines", () => {
  const text = (city: string) => aboutLines(city).flat()
    .map((p) => (typeof p === "string" ? p : `[${p.text}](${p.href})`)).join(" ");
  it("keeps Lviv's lines as they were", () => {
    expect(text("lviv")).toContain("«Львівобленерго»");
    expect(text("lviv")).not.toContain("Світлобот");
  });
});

describe("texts that name a city's sources", () => {
  it("say Svitlobot and Вінницяобленерго when Вінниця is open, ЛОЕ for Lviv and the test city", async () => {
    const { setCity } = await import("../src/city-data/current-city.ts");
    const { areaNames, openSources } = await import("../src/city-data/city-texts.ts");
    setCity("vinnytsia");
    expect(openSources()).toMatchObject({ hours: "Світлобот", addresses: "Вінницяобленерго" });
    setCity("test");
    expect(openSources().hours).toBe("ЛОЕ");
    setCity("lviv");
    expect(openSources().hours).toBe("ЛОЕ");
    expect(areaNames()).toBe("Львова та села Оброшине, Вінниці та Стрижавки, Івано-Франківська, Хмельницького");
  });

  it("say an unpublished day in the city's own words", async () => {
    const { setCity } = await import("../src/city-data/current-city.ts");
    const { barText } = await import("../src/app/schedule-bar-text.ts");
    const line = (over = {}) => barText({
      hasHours: false, hoursDate: null, updatedAt: null, offline: false, stale: false,
      today: "2026-12-25", notPublished: true, ...over,
    });
    for (const city of ["vinnytsia", "ivano-frankivsk"]) {
      setCity(city);
      expect(line()).toEqual({
        banner: null, line: "Графіка на сьогодні ще немає · Джерело: Світлобот", warning: null,
      });
      const old = line({ hasHours: true, hoursDate: "2026-12-24", updatedAt: "2026-12-24 14:20" });
      expect(old.banner).toContain("24 грудня");
      expect(old.line).toContain("ще немає");
    }
    setCity("lviv");
    expect(line().line).toBe("ЛОЕ не опублікувало графік на сьогодні · Джерело: ЛОЕ");
  });
});
