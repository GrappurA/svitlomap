import { describe, expect, it } from "vitest";
import {
  areaVerdict, type PowerReport, socketState, switchTimes, unknownVerdict,
} from "../src/index.ts";

const NOW = new Date("2026-12-13T12:00:00Z"); // 14:00 in Kyiv
const POINT = { lat: 49.84, lon: 24.03 };
const ago = (mins: number) => new Date(NOW.getTime() - mins * 60_000).toISOString();

function report(device: number, value: "on" | "off", mins: number,
  extra: Partial<PowerReport> = {}): PowerReport {
  return { subqueue: "1.1", buildingId: 1, ...POINT, value, device, at: ago(mins), ...extra };
}
const verdict = (reports: PowerReport[], outages: { from: string; to: string }[] | null = []) =>
  areaVerdict(reports, POINT, "1.1", outages, NOW);

describe("areaVerdict", () => {
  it("is none without reports", () => expect(verdict([]).kind).toBe("none"));

  it("keeps a lone report unconfirmed", () => {
    expect(verdict([report(1, "off", 5)])).toMatchObject({ kind: "unconfirmed", value: "off" });
  });

  it("confirms two devices until the older of them is an hour old", () => {
    expect(verdict([report(1, "off", 20), report(2, "off", 5)])).toMatchObject({
      kind: "confirmed", value: "off", until: NOW.getTime() + 40 * 60_000,
    });
  });

  it("lasts as long as the newest pair that is close enough", () => {
    expect(verdict([report(1, "off", 50), report(2, "off", 25), report(3, "off", 5)]))
      .toMatchObject({ until: NOW.getTime() + 35 * 60_000 });
  });

  it("counts a device once, with its newest report", () => {
    expect(verdict([report(1, "off", 20), report(1, "off", 5)]).kind).toBe("unconfirmed");
    expect(verdict([report(1, "off", 20), report(2, "off", 10), report(1, "on", 5)]))
      .toMatchObject({ kind: "unconfirmed", value: "on" });
  });

  it("needs the two within 30 minutes", () => {
    expect(verdict([report(1, "off", 45), report(2, "off", 5)]).kind).toBe("unconfirmed");
  });

  it("lets the larger side win and calls an even split disputed", () => {
    const off = [report(1, "off", 9), report(2, "off", 8)];
    expect(verdict([...off, report(3, "on", 1), report(4, "on", 2), report(5, "on", 3)]))
      .toMatchObject({ kind: "confirmed", value: "on" });
    expect(verdict([...off, report(3, "on", 1), report(4, "on", 2)]).kind).toBe("disputed");
    expect(verdict([off[0]!, report(3, "on", 1)]).kind).toBe("unconfirmed");
  });

  it("ignores reports older than an hour, too far or of another subqueue", () => {
    expect(verdict([report(1, "off", 61)]).kind).toBe("none");
    expect(verdict([report(1, "off", 1, { lat: POINT.lat + 0.003 })]).kind).toBe("none"); // 334 m
    expect(verdict([report(1, "off", 1, { subqueue: "1.2" })]).kind).toBe("none");
    expect(verdict([report(1, "off", 1, { lat: POINT.lat + 0.0026 })]).kind).toBe("unconfirmed");
  });

  it("drops reports made before the last scheduled switch", () => {
    const outages = [{ from: "13:50", to: "16:00" }];
    expect(verdict([report(1, "on", 20), report(2, "on", 15)], outages).kind).toBe("none");
    expect(verdict([report(1, "on", 5), report(2, "on", 2)], outages).kind).toBe("confirmed");
  });

  it("ends an override at the next scheduled switch", () => {
    expect(verdict([report(1, "off", 5), report(2, "off", 2)], [{ from: "14:20", to: "16:00" }]))
      .toMatchObject({ until: NOW.getTime() + 20 * 60_000 });
  });
});

describe("switchTimes", () => {
  it("joins touching outages", () => {
    const outages = [{ from: "12:00", to: "13:00" }, { from: "13:00", to: "15:00" }];
    expect(switchTimes(outages, NOW)).toEqual({
      last: NOW.getTime() - 120 * 60_000, next: NOW.getTime() + 60 * 60_000,
    });
  });
});

describe("unknownVerdict", () => {
  const votes = (count: number, value: "on" | "off" = "on", from = 1) =>
    Array.from({ length: count }, (_, i) => report(from + i, value, i + 1, { subqueue: null }));

  it("needs five devices", () => {
    expect(unknownVerdict(votes(4), 1, NOW).kind).toBe("unconfirmed");
    expect(unknownVerdict(votes(5), 1, NOW)).toMatchObject({ kind: "confirmed", value: "on" });
  });

  it("needs more than the other side", () => {
    expect(unknownVerdict([...votes(5), ...votes(5, "off", 10)], 1, NOW).kind).toBe("disputed");
  });

  it("does not spread to other buildings", () => {
    expect(unknownVerdict(votes(5), 2, NOW).kind).toBe("none");
  });
});

describe("socketState", () => {
  it("takes the newest report for three hours", () => {
    const sockets = [
      { placeId: "a", value: "on" as const, at: ago(100) },
      { placeId: "a", value: "off" as const, at: ago(10) },
      { placeId: "b", value: "on" as const, at: ago(181) },
    ];
    expect(socketState(sockets, "a", NOW)?.value).toBe("off");
    expect(socketState(sockets, "b", NOW)).toBeNull();
  });
});
