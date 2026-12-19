// Feature 1: the saved position, what «Де зарядитись» starts from, following, the guide link and hint.
import { describe, expect, it } from "vitest";
import { isInstallPath, isLocationPath } from "../src/app/open-link.ts";
import { PRIVACY } from "../src/features/about/about-text.ts";
import { HELP_GUIDES } from "../src/features/location-help/location-help-text.ts";
import { movedEnough, oldPointText, startPoint } from "../src/features/places/start-point.ts";
import { parsePosition } from "../src/state/last-position.ts";
import { hintWanted } from "../src/state/location-hint.ts";
import type { Platform } from "../src/state/platform.ts";

const NOW = Date.UTC(2026, 11, 19, 12, 0);
const MIN = 60_000;
const saved = (minutesAgo: number) => ({ lat: 49.84, lon: 24.03, at: NOW - minutesAgo * MIN });

describe("saved position", () => {
  it("reads a stored point", () => {
    expect(parsePosition(JSON.stringify({ lat: 49.8, lon: 24, at: 5 }))).toEqual({ lat: 49.8, lon: 24, at: 5 });
  });

  it("drops missing, broken or partial values", () => {
    expect(parsePosition(null)).toBeNull();
    expect(parsePosition("{oops")).toBeNull();
    expect(parsePosition(JSON.stringify({ lat: 49.8, lon: 24 }))).toBeNull();
    expect(parsePosition(JSON.stringify({ lat: "49.8", lon: 24, at: 1 }))).toBeNull();
    expect(parsePosition("null")).toBeNull();
  });
});

describe("startPoint", () => {
  it("uses a point under 5 minutes old without asking", () => {
    expect(startPoint(saved(4), NOW)).toEqual({ kind: "use", point: { lat: 49.84, lon: 24.03 } });
  });

  it("shows an older point with its age while asking", () => {
    expect(startPoint(saved(6), NOW)).toEqual({ kind: "show", point: { lat: 49.84, lon: 24.03 }, minutes: 6 });
    expect(startPoint(saved(23 * 60 + 59), NOW).kind).toBe("show");
  });

  it("only asks with a point a day old, none, or one from the future", () => {
    expect(startPoint(saved(25 * 60), NOW)).toEqual({ kind: "ask" });
    expect(startPoint(saved(24 * 60), NOW)).toEqual({ kind: "ask" });
    expect(startPoint(null, NOW)).toEqual({ kind: "ask" });
    expect(startPoint(saved(-10), NOW)).toEqual({ kind: "ask" });
  });

  it("words the age in minutes, then hours", () => {
    expect(oldPointText(20, true)).toBe("Показано за вашим місцем 20 хв тому. Уточнюємо…");
    expect(oldPointText(130, false)).toBe("Показано за вашим місцем 2 год тому.");
  });
});

describe("movedEnough", () => {
  const from = { lat: 49.84, lon: 24.03 };
  // 0.00045° of latitude is about 50 m.
  it("waits for 50 m", () => {
    expect(movedEnough(from, { lat: 49.84044, lon: 24.03 })).toBe(false);
    expect(movedEnough(from, { lat: 49.84046, lon: 24.03 })).toBe(true);
  });

  it("moves when there is no point yet", () => {
    expect(movedEnough(null, from)).toBe(true);
  });
});

describe("location guide", () => {
  it("is /location only", () => {
    expect(["/location", "/location/"].map(isLocationPath)).toEqual([true, true]);
    expect(["/", "/locations", "/install"].map(isLocationPath)).toEqual([false, false, false]);
    expect(isInstallPath("/location")).toBe(false);
  });

  it("names the iPhone setting that worked and Android's own", () => {
    expect(HELP_GUIDES.ios.steps.map((step) => step.text).join(" ")).toContain("Вебсайти Safari");
    expect(HELP_GUIDES.ios.steps.at(-1)?.text).toContain("За використання програми");
    expect([...HELP_GUIDES.ios.steps, ...HELP_GUIDES.android.steps].every((step) => step.picture)).toBe(true);
    expect(HELP_GUIDES.android.steps.map((step) => step.text).join(" ")).toContain("Місцезнаходження");
  });

  it("says in the privacy lines that the last position stays on the phone", () => {
    expect(PRIVACY.some((line) => line.includes("лише на телефоні"))).toBe(true);
  });
});

describe("iPhone hint", () => {
  const phone = (os: Platform["os"], installed: boolean): Platform => ({ os, installed, inApp: false });

  it("is for the iPhone home-screen app, once", () => {
    expect(hintWanted(phone("ios", true), false)).toBe(true);
    expect(hintWanted(phone("ios", true), true)).toBe(false);
    expect(hintWanted(phone("ios", false), false)).toBe(false);
    expect(hintWanted(phone("android", true), false)).toBe(false);
  });
});
