import { describe, expect, it } from "vitest";
import { confirmedReturn, type PowerReport } from "../src/index.ts";

const NOW = new Date("2026-12-13T12:00:00Z"); // 14:00 in Kyiv
const POINT = { lat: 49.84, lon: 24.03 };
const at = (mins: number) => NOW.getTime() - mins * 60_000;

function report(device: number, value: "on" | "off", mins: number): PowerReport {
  return {
    subqueue: "1.1", buildingId: 1, ...POINT, value, device, at: new Date(at(mins)).toISOString(),
  };
}
const back = [report(1, "on", 6), report(2, "on", 2)];
const run = (reports: PowerReport[], outages: { from: string; to: string }[] | null = []) =>
  confirmedReturn(reports, POINT, "1.1", outages, NOW);

describe("confirmedReturn", () => {
  it("needs power to have been known off", () => expect(run(back)).toBeNull());

  it("fires during a scheduled outage", () => {
    expect(run(back, [{ from: "13:00", to: "16:00" }])).toEqual({ at: at(2), offAt: at(60) });
  });

  it("fires up to an hour after a scheduled outage", () => {
    expect(run(back, [{ from: "11:00", to: "13:30" }])).toEqual({ at: at(2), offAt: at(180) });
    expect(run(back, [{ from: "11:00", to: "12:59" }])).toBeNull();
  });

  it("fires after two devices said off", () => {
    // The same two devices: their newer «є» replaces their vote.
    const off = [report(1, "off", 50), report(2, "off", 40)];
    expect(run([...back, ...off])).toEqual({ at: at(2), offAt: at(40) });
  });

  it("stays quiet while as many others still say off", () => {
    expect(run([...back, report(3, "off", 50), report(4, "off", 40)])).toBeNull();
  });

  it("ignores a lone off report, and one device saying it twice", () => {
    expect(run([...back, report(3, "off", 40)])).toBeNull();
    expect(run([...back, report(3, "off", 50), report(3, "off", 40)])).toBeNull();
  });

  it("needs a confirmed on", () => {
    expect(run([report(1, "on", 2)], [{ from: "13:00", to: "16:00" }])).toBeNull();
  });
});
