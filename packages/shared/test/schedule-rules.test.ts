import { describe, expect, it } from "vitest";
import { isCurrentDate, isStale, kyivDate, readGroups, subqueueSchedules } from "../src/index.ts";

const NOW = new Date("2026-12-13T12:00:00Z");

describe("status rules", () => {
  it("uses the Kyiv date in winter and summer", () => {
    expect(kyivDate(new Date("2026-12-13T21:59:00Z"))).toBe("2026-12-13");
    expect(kyivDate(new Date("2026-12-13T22:00:00Z"))).toBe("2026-12-14");
    expect(kyivDate(new Date("2026-06-13T21:00:00Z"))).toBe("2026-06-14");
  });

  it("accepts schedule dates one day either side of today", () => {
    expect(["12", "13", "14"].every((d) => isCurrentDate(`2026-12-${d}`, NOW))).toBe(true);
    expect(isCurrentDate("2026-12-11", NOW)).toBe(false);
    expect(isCurrentDate("2026-12-15", NOW)).toBe(false);
  });

  it("is stale only after more than 60 minutes", () => {
    expect(isStale("2026-12-13T11:00:00Z", NOW)).toBe(false);
    expect(isStale("2026-12-13T10:59:59Z", NOW)).toBe(true);
    expect(isStale(null, NOW)).toBe(true);
    expect(isStale("nonsense", NOW)).toBe(true);
  });

  it("turns damaged stored data into unknown", () => {
    expect(readGroups("{")).toBeNull();
    expect(readGroups("null")).toBeNull();
    const groups = readGroups('{"1.1":[],"1.2":"on","2.1":[{}]}')!;
    expect(groups["1.1"]).toEqual([]);
    expect(groups["1.2"]).toBeNull();
    expect(groups["2.1"]).toBeNull();
  });

  it("never reports power on without a schedule", () => {
    expect(subqueueSchedules(["2.1", "1.1"], null)).toEqual([
      { subqueue: "1.1", outages: null },
      { subqueue: "2.1", outages: null },
    ]);
  });
});
