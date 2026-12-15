import { describe, expect, it } from "vitest";
import { cleanPlaceName, inServiceArea } from "../src/place-rules.ts";

describe("cleanPlaceName", () => {
  it("trims and keeps ordinary names", () => {
    expect(cleanPlaceName("  Кав’ярня «Ось» №1  ")).toBe("Кав’ярня «Ось» №1");
    expect(cleanPlaceName("x".repeat(60))).toHaveLength(60);
  });

  it.each(["", "  ", "x".repeat(61), "a\u0000b", "a\nb", "a​b", "a‮b", "\ud800", 5, null])(
    "refuses %j", (value) => {
      expect(cleanPlaceName(value)).toBeNull();
    });
});

describe("inServiceArea", () => {
  it("covers Lviv and not Kyiv or the far surroundings", () => {
    expect(inServiceArea({ lat: 49.8397, lon: 24.0297 })).toBe(true);
    expect(inServiceArea({ lat: 49.765, lon: 23.89 })).toBe(true);
    expect(inServiceArea({ lat: 50.45, lon: 30.52 })).toBe(false);
    expect(inServiceArea({ lat: 49.91, lon: 24.03 })).toBe(false);
  });

  it("covers Оброшине, but not what lies between or beyond", () => {
    expect(inServiceArea({ lat: 49.785, lon: 23.87 })).toBe(true);
    expect(inServiceArea({ lat: 49.792, lon: 23.839 })).toBe(true);  // its small western part
    expect(inServiceArea({ lat: 49.84, lon: 23.87 })).toBe(false);
    expect(inServiceArea({ lat: 49.785, lon: 23.8 })).toBe(false);
  });
});
