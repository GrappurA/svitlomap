// Svitlobot reader and hour slots, against copies saved 2026-12-19.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  maskOutages, outageMask, parseSvitlobot, slotsOutages, SUBQUEUES,
} from "../src/index.ts";

const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures/vinnytsia/${name}`, import.meta.url), "utf8");
const o = (from: string, to: string) => ({ from, to });

describe("hour masks", () => {
  it("round-trips and joins touching outages", () => {
    expect(maskOutages(outageMask([o("08:00", "09:30"), o("09:30", "10:00"), o("23:00", "24:00")])))
      .toEqual([o("08:00", "10:00"), o("23:00", "24:00")]);
    expect(maskOutages(outageMask([]))).toEqual([]);
  });
});

describe("parseSvitlobot", () => {
  it("reads slots, including half hours", () => {
    const slots = new Array(24).fill(0);
    slots[8] = 1; slots[9] = 2; slots[17] = 3; slots[18] = 1;
    expect(slotsOutages(slots)).toEqual([o("08:00", "09:30"), o("17:30", "19:00")]);
  });

  it.each([[null], [[0, 1]], [new Array(24).fill(4)], [new Array(24).fill(0.5)]])(
    "treats slots %j as unknown", (slots) => expect(slotsOutages(slots)).toBeNull(),
  );

  it("reads the saved file: no outages today, tomorrow not published", () => {
    const file = parseSvitlobot(JSON.parse(fixture("svitlobot-1.1.json")), "1.1")!;
    expect(file.sourceUpdatedAt).toBe("2026-12-18T19:46:03+02:00");
    expect(file.days.get("2026-12-14")).toEqual([o("08:00", "10:00"), o("14:00", "16:00"),
      o("18:00", "22:00")]);
    expect(file.days.get("2026-12-19")).toEqual([]);
    expect(file.days.get("2026-12-20")).toBeNull();
    expect(file.days.has("2026-12-21")).toBe(false);
  });

  it("refuses a file for another subqueue or without days", () => {
    expect(parseSvitlobot(JSON.parse(fixture("svitlobot-1.1.json")), "1.2")).toBeNull();
    expect(parseSvitlobot({ group: "1.1" }, "1.1")).toBeNull();
    expect(parseSvitlobot(null, "1.1")).toBeNull();
  });
});
