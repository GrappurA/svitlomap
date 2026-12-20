// Audit F5: «Завтра» in «Мої місця» follows the saved addresses' own cities, not the open city.
import { describe, expect, it } from "vitest";
import { lineHours } from "../src/features/lines/line-hours.ts";
import { tomorrowReady } from "../src/features/lines/tomorrow-ready.ts";

const day = (from: string) => ({ "1.1": [{ from, to: "10:00" }] }) as any;
const city = (tomorrow: unknown) => ({ groups: day("06:00"), hoursDate: null, tomorrow }) as any;

describe("tomorrowReady", () => {
  it("is on for a Вінниця address with tomorrow while Lviv, open, has none", () => {
    const schedules = { lviv: city(null), vinnytsia: city(day("12:00")) } as any;
    const open = schedules.lviv;
    const lines = [{ city: "lviv" }, { city: "vinnytsia" }];
    expect(tomorrowReady(lines, schedules, open)).toBe(true);
    // Each card then reads its own city: Вінниця has tomorrow, Lviv says it is not published.
    expect(lineHours(lines[1]!, schedules, open).tomorrow).toBe(schedules.vinnytsia.tomorrow);
    expect(lineHours(lines[0]!, schedules, open).tomorrow).toBeNull();
  });

  it("is on the other way round: Lviv address with tomorrow while Вінниця is open", () => {
    const schedules = { lviv: city(day("12:00")), vinnytsia: city(null) } as any;
    expect(tomorrowReady([{ city: "vinnytsia" }, {}], schedules, schedules.vinnytsia)).toBe(true);
  });

  it("is off when no saved address's city has tomorrow, even if the open city has it", () => {
    const schedules = { lviv: city(day("12:00")), vinnytsia: city(null) } as any;
    expect(tomorrowReady([{ city: "vinnytsia" }], schedules, schedules.lviv)).toBe(false);
  });

  it("follows the open city with nothing saved", () => {
    const schedules = { lviv: city(day("12:00")), vinnytsia: city(null) } as any;
    expect(tomorrowReady([], schedules, schedules.lviv)).toBe(true);
    expect(tomorrowReady([], schedules, schedules.vinnytsia)).toBe(false);
  });
});
