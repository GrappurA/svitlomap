// Feature 3 in the app: each city's schedule kept apart, lines read their own city, credits per city.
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
  it("credits Svitlobot under CC BY 4.0 for Вінниця, with links", () => {
    expect(text("vinnytsia")).toContain("[Світлобот](https://svitlobot.in.ua)");
    expect(text("vinnytsia")).toContain("[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.uk)");
    expect(text("vinnytsia")).toContain("формат змінено");
    expect(text("vinnytsia")).toContain("«Вінницяобленерго»");
  });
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
    expect(areaNames()).toBe("Львова та села Оброшине"); // only Lviv counts: as before
  });
});
