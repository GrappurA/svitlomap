// Svitlobot and svitlo.live readers and their comparison, against copies saved 2026-12-19.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  compareDay, compareOutages, countMatches, maskOutages, outageMask, parseSvitloLive,
  parseSvitlobot, slotsOutages, SUBQUEUES, worstMatch,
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

describe("parseSvitloLive", () => {
  it("reads today's 12 tables and leaves out unpublished tomorrow", () => {
    const days = parseSvitloLive(fixture("svitlolive-2026-12-19.html"));
    expect([...days.keys()]).toEqual(["2026-12-19"]);
    const today = days.get("2026-12-19")!;
    expect(Object.keys(today)).toEqual(SUBQUEUES);
    expect(today["1.1"]).toEqual([o("08:00", "10:00"), o("12:00", "16:00"), o("18:00", "22:00")]);
    expect(SUBQUEUES.every((g) => Array.isArray(today[g]))).toBe(true);
  });

  it("marks a subqueue with an unknown cell as unknown", () => {
    const cells = (classes: string[]) => classes.map((c) => `<td class="${c}">x</td>`).join("");
    const table = (g: string, classes: string[]) => `<table class="graph"><tbody><tr>
      <td>20.12.2026</td><td>00:00</td></tr><tr><td>Черга ${g}</td>${cells(classes)}</tr></tbody></table>`;
    const on = new Array(24).fill("on");
    const days = parseSvitloLive(table("1.1", on) + table("1.2", [...on.slice(1), "noinfo"]));
    expect(days.get("2026-12-20")!["1.1"]).toEqual([]);
    expect(days.get("2026-12-20")!["1.2"]).toBeNull();
    expect(parseSvitloLive("<html>nothing</html>").size).toBe(0);
  });
});

describe("compareOutages", () => {
  it.each([
    [[o("08:00", "10:00")], [o("08:00", "10:00")], "same"],
    [[], [], "same"],
    [[o("08:00", "09:30")], [o("08:00", "10:00")], "rounding"],
    [[o("08:30", "10:00")], [o("09:00", "10:00")], "rounding"],
    [[o("08:00", "09:30")], [o("08:00", "09:00")], "rounding"],
    [[o("08:00", "10:00")], [o("08:00", "11:00")], "differ"],
    [[], [o("08:00", "10:00")], "differ"],
    [null, [], "one_missing"],
    [[], null, "one_missing"],
    [null, null, "none"],
  ] as const)("%j vs %j is %s", (main, backup, expected) => {
    expect(compareOutages(main as never, backup as never)).toBe(expected);
  });

  it("finds the 19 Dec disagreement in the saved copies", () => {
    const live = parseSvitloLive(fixture("svitlolive-2026-12-19.html")).get("2026-12-19")!;
    const bot = Object.fromEntries(SUBQUEUES.map((g) => [g,
      parseSvitlobot(JSON.parse(fixture(`svitlobot-${g}.json`)), g)!.days.get("2026-12-19")!]));
    const matches = compareDay(bot as never, live, false);
    expect(matches["1.1"]).toBe("differ");
    expect(worstMatch(matches)).toBe("differ");
  });
});

describe("compareDay", () => {
  it("marks every subqueue error when a source failed, and counts", () => {
    const matches = compareDay(null, null, true);
    expect(worstMatch(matches)).toBe("error");
    expect(countMatches(matches)).toBe("error 12");
    expect(countMatches(compareDay(null, null, false))).toBe("none 12");
  });
});
