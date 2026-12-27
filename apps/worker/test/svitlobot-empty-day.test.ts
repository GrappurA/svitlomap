// A day Svitlobot filled with zeros is not «no outages» (docs/unpublished-hours-plan.md).
// fixtures/svitlobot-midnights.json: real files of 14-25.12.2026, only the day itself, each state
// from noon the day before; "empty" days are the 8 that turned to zeros at 00:01 unpublished.
import { readFileSync } from "node:fs";
import { SUBQUEUES } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runCron } from "../src/cron.ts";
import { hasNoOutages, isWhole } from "../src/svitlobot/empty-day.ts";
import { SVITLOBOT_CITIES } from "../src/svitlobot/cities.ts";
import { nextDate } from "../src/schedule/next-date.ts";
import { fakeD1 } from "./fake-d1.ts";

afterEach(() => vi.restoreAllMocks());

interface State { at: string; slots: string[] } // 12 subqueues; "" the day is not in the file
interface RealDay { city: string; day: string; kind: "empty" | "published"; states: State[] }
const REAL = JSON.parse(readFileSync(
  new URL("./fixtures/svitlobot-midnights.json", import.meta.url), "utf8")) as RealDay[];

const ZERO = "0".repeat(24);
const CUT = "0".repeat(12) + "11" + "0".repeat(10); // 12:00-14:00
const all = (slots: string) => SUBQUEUES.map(() => slots);
const DAY = "2026-12-24";
const at = (time: string, day = DAY) => new Date(`${day}T${time}:00+02:00`);

/** Files that hold `days` now; the job runs whenever the test says. */
function setup(city = "vinnytsia") {
  const { db, sqlite } = fakeD1();
  const source = SVITLOBOT_CITIES.find((one) => one.city === city)!;
  const emails: unknown[] = [];
  let days: Record<string, string[]> = {};
  let down = false;
  let full = 0;
  const fetcher = async (url: string, init: RequestInit) => {
    if (!url.includes("/timetables/")) return new Response("[]"); // the comparison job
    if (down) return new Response("no", { status: 503 });
    const group = url.split("/").pop()!.replace(".json", "");
    const index = SUBQUEUES.indexOf(group as never);
    const text = JSON.stringify({
      group, source_updated_at: "2026-12-23T12:00:00+02:00",
      days: Object.entries(days).filter(([, slots]) => slots[index])
        .map(([date, slots]) => ({ date, slots: [...slots[index]!].map(Number) })),
    });
    const etag = JSON.stringify(text.replace(/\D/g, ""));
    if (new Headers(init.headers).get("if-none-match") === etag) return new Response(null, { status: 304 });
    full++;
    return new Response(text, { headers: { etag } });
  };
  const env = {
    DB: db, FEEDBACK_TO: "owner@example.com", EMAIL: { send: async (m: unknown) => void emails.push(m) },
  } as any;
  return {
    emails,
    files: (next: Record<string, string[]>) => { days = next; },
    setDown: (value: boolean) => { down = value; },
    /** Runs the job; returns how many files were read in full. */
    run: async (now: Date) => {
      full = 0;
      const due = new Date(Date.UTC(2026, 11, 21, 0, source.minute)); // two cities may share a trigger
      await runCron(env, fetcher, now, source.cron, due);
      return full;
    },
    /** What is stored for a day: nothing, «no outages», or how many subqueues have some. */
    stored: (day: string) => {
      const row = sqlite.prepare("SELECT groups_json AS g, fetched_at AS f FROM schedules WHERE date = ?")
        .get(day) as { g: string; f: string } | undefined;
      if (!row) return null;
      const groups = Object.values(JSON.parse(row.g)) as (unknown[] | null)[];
      return {
        cut: groups.filter((g) => g?.length).length, unknown: groups.filter((g) => !g).length,
        fetchedAt: row.f,
      };
    },
    state: () => sqlite.prepare("SELECT * FROM city_fetch_state").get() as any,
  };
}

describe("the pure checks", () => {
  const day = (outages: unknown) => Object.fromEntries(SUBQUEUES.map((g) => [g, outages])) as any;
  it("sees no outages also when a subqueue is unknown, but such a day is not whole", () => {
    expect(hasNoOutages(day([]))).toBe(true);
    expect(hasNoOutages({ ...day([]), "3.1": null })).toBe(true);
    expect(hasNoOutages({ ...day([]), "3.1": [{ from: "01:00", to: "02:00" }] })).toBe(false);
    expect(isWhole(day([]))).toBe(true);
    expect(isWhole({ ...day([]), "3.1": null })).toBe(false);
  });
});

describe("real days", () => {
  it("holds the 8 unpublished days and some ordinary ones", () => {
    expect(REAL.filter((one) => one.kind === "empty")).toHaveLength(8);
    expect(REAL.filter((one) => one.kind === "published").length).toBeGreaterThanOrEqual(5);
  });

  it.each(REAL.map((one) => [one.city, one.day, one] as const))("%s %s", async (city, day, real) => {
    const t = setup(city);
    const eve = new Date(at("12:00", day).getTime() - 86_400_000);
    const before = eve.toISOString().slice(0, 10);
    let published = false; // hours for the day itself, in its own files, since midnight
    for (const state of real.states) {
      const now = new Date(Date.parse(state.at) + 60_000);
      t.files({ [before]: all(CUT), [day]: state.slots });
      await t.run(now);
      if (now < at("00:00", day)) continue;
      const stored = t.stored(day);
      const zeros = state.slots.every((slots) => slots === ZERO);
      published ||= !zeros;
      if (real.kind === "empty" && !published) {
        expect(t.state()).toMatchObject({ last_error: "empty", fail_count: 0 });
        // Nothing, or the half published the evening before (Вінниця 21.12); never «no outages».
        expect(stored === null || stored.cut > 0).toBe(true);
      } else {
        expect(t.state().last_error).toBeNull();
        expect(stored).toMatchObject({
          cut: state.slots.filter((slots) => /[123]/.test(slots)).length, unknown: 0,
        });
      }
    }
    expect(t.emails).toHaveLength(0);
  });
});

describe("an unpublished day", () => {
  const eve = async (t: ReturnType<typeof setup>) => {
    t.files({ "2026-12-23": all(CUT) });
    await t.run(at("23:55", "2026-12-23"));
    t.files({ "2026-12-23": all(CUT), [DAY]: all(ZERO) });
  };

  it("stays unstored, asks only if changed, and never emails the owner", async () => {
    const t = setup();
    await eve(t);
    expect(await t.run(at("00:05"))).toBe(12);
    for (let n = 1; n <= 12; n++) {
      expect(await t.run(new Date(at("00:05").getTime() + n * 600_000))).toBe(0);
      expect(t.state()).toMatchObject({ last_error: "empty", fail_count: 0, failing_since: null });
    }
    expect(t.stored(DAY)).toBeNull();
    expect(t.emails).toHaveLength(0);
  });

  it("takes the hours published at noon in the next run, and a cancellation after them", async () => {
    const t = setup();
    await eve(t);
    await t.run(at("00:05"));
    t.files({ [DAY]: all(CUT) });
    await t.run(at("12:05"));
    expect(t.stored(DAY)).toMatchObject({ cut: 12 });
    expect(t.state().last_error).toBeNull();
    t.files({ [DAY]: all(ZERO) });
    await t.run(at("12:15"));
    expect(t.stored(DAY)).toMatchObject({ cut: 0, unknown: 0 }); // «no outages»: the day was held
    expect(t.state().last_error).toBeNull();
  });

  it("still stores tomorrow", async () => {
    const t = setup();
    await eve(t);
    await t.run(at("00:05"));
    t.files({ [DAY]: all(ZERO), [nextDate(DAY)]: all(CUT) });
    await t.run(at("18:05"));
    expect(t.stored(DAY)).toBeNull();
    expect(t.stored(nextDate(DAY))).toMatchObject({ cut: 12 });
  });

  it("is still found empty after failed runs, in the evening before or during the day", async () => {
    const t = setup();
    await eve(t);
    t.setDown(true);
    await t.run(at("23:58", "2026-12-23"));
    await t.run(at("00:05"));
    t.setDown(false);
    await t.run(at("00:15"));
    expect(t.state()).toMatchObject({ last_error: "empty", fail_count: 0 });
    t.setDown(true);
    await t.run(at("00:25"));
    expect(t.state().last_error).toContain("HTTP 503");
    t.setDown(false);
    expect(await t.run(at("00:35"))).toBe(12); // the reason was lost, so everything is read again
    expect(t.state().last_error).toBe("empty");
    expect(t.stored(DAY)).toBeNull();
  });

  it("does not take zeros over half a schedule, and lets that half grow stale", async () => {
    const t = setup();
    const half = SUBQUEUES.map((_, n) => (n < 6 ? CUT : ""));
    t.files({ "2026-12-23": all(CUT), [DAY]: half });
    await t.run(at("20:05", "2026-12-23"));
    t.files({ "2026-12-23": all(CUT), [DAY]: all(ZERO) });
    await t.run(at("00:05"));
    expect(await t.run(at("00:15"))).toBe(0);
    expect(t.stored(DAY)).toEqual({
      cut: 6, unknown: 6, fetchedAt: at("20:05", "2026-12-23").toISOString(),
    });
    expect(t.state().last_error).toBe("empty");
  });

  it("keeps a day announced in advance as free of outages", async () => {
    const t = setup();
    t.files({ "2026-12-23": all(CUT), [DAY]: all(ZERO) });
    await t.run(at("20:05", "2026-12-23"));
    await t.run(at("00:05"));
    expect(t.stored(DAY)).toMatchObject({ cut: 0, unknown: 0 });
    expect(t.state().last_error).toBeNull();
  });
});
