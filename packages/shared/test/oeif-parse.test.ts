import { describe, expect, it } from "vitest";
import { oeifGroups, oeifUpdatedAt, parseOeif } from "../src/index.ts";

const off = (from: string, to: string, more = {}) =>
  ({ shutdownHours: `${from}-${to}`, from, to, status: 1, ...more });
const day = (outages: unknown, eventDate = "22.12.2026") =>
  ({ eventDate, queues: { "1.1": outages }, createdAt: "21.12.2026 20:35", scheduleApprovedSince: "22.12.2026 07:17" });
const outagesOf = (outages: unknown) => parseOeif([day(outages)], "1.1")!.days.get("2026-12-22")!.outages;

describe("the power company's hours feed", () => {
  it("reads a real answer", () => {
    const answer = parseOeif([day([off("17:00", "20:00")])], "1.1")!;
    expect(answer.days.get("2026-12-22")).toEqual({
      outages: [{ from: "17:00", to: "20:00" }], updatedAt: "2026-12-21 20:35",
    });
  });

  it("reads an empty list as a published day without outages, and midnight as the day's end", () => {
    expect(outagesOf([])).toEqual([]);
    expect(outagesOf([off("20:00", "00:00")])).toEqual([{ from: "20:00", to: "24:00" }]);
    expect(outagesOf([off("20:00", "24:00")])).toEqual([{ from: "20:00", to: "24:00" }]);
  });

  it("sorts the outages of a day", () => {
    expect(outagesOf([off("17:00", "20:00"), off("03:00", "06:30")])!.map((o) => o.from))
      .toEqual(["03:00", "17:00"]);
  });

  it("makes the day unknown when anything is not understood", () => {
    for (const bad of [
      undefined, null, "none", [null], [off("17:00", "20:00", { status: 2 })], [off("20:00", "17:00")],
      [off("25:00", "26:00")], [off("17:00", "20:00", { shutdownHours: "17:00-21:00" })],
      [off("17:00", "20:00"), off("x", "y")],
    ]) expect(outagesOf(bad)).toBeNull();
  });

  it("makes a day given twice unknown", () => {
    const answer = parseOeif([day([]), day([off("17:00", "20:00")])], "1.1")!;
    expect(answer.days.get("2026-12-22")!.outages).toBeNull();
  });

  it("refuses what is not a list of days, but takes an empty list", () => {
    for (const bad of [null, {}, "x", [null], [day([], "31.02.2026")], [{ queues: {} }]]) {
      expect(parseOeif(bad, "1.1")).toBeNull();
    }
    expect(parseOeif([], "1.1")!.days.size).toBe(0);
  });

  it("joins the answers of one day; a missing one is unknown", () => {
    const answers = [parseOeif([day([off("17:00", "20:00")])], "1.1")!, parseOeif([], "1.2")!];
    const groups = oeifGroups(answers, "2026-12-22");
    expect(groups["1.1"]).toEqual([{ from: "17:00", to: "20:00" }]);
    expect([groups["1.2"], groups["6.2"]]).toEqual([null, null]);
    expect(oeifUpdatedAt(answers, "2026-12-22")).toBe("2026-12-21 20:35");
    expect(oeifUpdatedAt(answers, "2026-12-23")).toBeNull();
  });
});
