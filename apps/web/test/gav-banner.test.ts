import type { GavAlert, GavAnswer } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { gavText } from "../src/app/gav-text.ts";
import { houseNotices } from "../src/app/outage-text.ts";
import { liveAlerts, readGav } from "../src/state/gav.ts";

const NOW = new Date("2026-12-23T07:30:00Z"); // Kyiv 09:30
const alert: GavAlert = { kind: "gav", since: "2026-12-23 08:40", groups: null, postId: 1, expiresAt: "2026-12-23T14:55:00Z" };
const answer: GavAnswer = { fetchedAt: "2026-12-23T07:25:00Z", alerts: [alert] };

describe("the ГАВ banner", () => {
  it("says the kind and since when", () => {
    expect(gavText(alert, NOW)).toBe("Аварійні відключення (ГАВ) в області з 08:40. Графік може не діяти.");
    expect(gavText({ ...alert, kind: "sgav", since: "2026-12-22 23:10" }, NOW))
      .toBe("Спеціальні аварійні відключення (СГАВ) в області з 22.12 23:10. Графік може не діяти.");
  });

  it("shows nothing from a copy over an hour old, or after the warning expired", () => {
    expect(liveAlerts(answer, NOW)).toEqual([alert]);
    expect(liveAlerts(answer, new Date("2026-12-23T08:25:00Z"))).toEqual([]);
    expect(liveAlerts({ fetchedAt: "2026-12-23T14:54:00Z", alerts: [alert] }, new Date("2026-12-23T14:55:00Z"))).toEqual([]);
    expect(liveAlerts(undefined, NOW)).toEqual([]);
    expect(readGav({ error: "x" })).toBeNull();
  });
});

describe("a Хмельницький notice", () => {
  it("names its company and its own word for limits", () => {
    const [line] = houseNotices([{ id: "e-0", kind: "limits", from: "2026-12-23 08:00", until: null,
      confirmed: true, points: [[49.4, 27]], city: "khmelnytskyi" }], () => true, NOW);
    expect(line).toMatchObject({ text: "Мережеві обмеження з 08:00", company: "Хмельницькобленерго" });
  });
});
