import { describe, expect, it } from "vitest";
import { dayPeriods, wholeDayPeriods } from "../src/app/day-timeline.ts";

const at = (utc: string) => new Date(`2026-12-13T${utc}:00Z`); // Kyiv is two hours ahead
const texts = (outages: { from: string; to: string }[], utc: string) =>
  dayPeriods(outages, at(utc)).map((p) => `${p.on ? "+" : "-"}${p.text}`);
const day = [{ from: "18:30", to: "20:00" }, { from: "11:30", to: "14:00" }];

describe("dayPeriods", () => {
  it("lists what is ahead, starting with now", () => {
    expect(texts(day, "08:35") /* 10:35 */).toEqual([
      "+світло є до 11:30", "-відключення 11:30–14:00", "+світло є 14:00–18:30",
      "-відключення 18:30–20:00", "+світло є з 20:00",
    ]);
  });

  it("starts with the outage going on, and drops ended ones", () => {
    expect(texts(day, "10:00")).toEqual([
      "-відключення до 14:00", "+світло є 14:00–18:30", "-відключення 18:30–20:00",
      "+світло є з 20:00",
    ]);
  });

  it("joins touching outages and stops at midnight", () => {
    expect(texts([{ from: "20:00", to: "22:00" }, { from: "22:00", to: "24:00" }], "10:00"))
      .toEqual(["+світло є до 20:00", "-відключення 20:00–24:00"]);
  });

  it("says when nothing is left", () => {
    expect(texts(day, "19:00")).toEqual(["+світло є, до кінця доби без відключень"]);
    expect(texts([], "08:00")).toEqual(["+світло є, до кінця доби без відключень"]);
  });
});

describe("wholeDayPeriods", () => {
  const list = (outages: { from: string; to: string }[]) =>
    wholeDayPeriods(outages).map((p) => `${p.on ? "+" : "-"}${p.text}`);

  it("covers the day from 00:00 to 24:00", () => {
    expect(list(day)).toEqual([
      "+світло є 00:00–11:30", "-відключення 11:30–14:00", "+світло є 14:00–18:30",
      "-відключення 18:30–20:00", "+світло є 20:00–24:00",
    ]);
  });

  it("starts and ends with an outage, and joins touching ones", () => {
    expect(list([{ from: "00:00", to: "03:00" }, { from: "03:00", to: "05:00" }, { from: "22:00", to: "24:00" }]))
      .toEqual(["-відключення 00:00–05:00", "+світло є 05:00–22:00", "-відключення 22:00–24:00"]);
  });

  it("says so when nothing is planned", () => {
    expect(list([])).toEqual(["+світло є, відключень не заплановано"]);
  });
});
