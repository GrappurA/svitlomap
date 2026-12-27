import { describe, expect, it, vi } from "vitest";
import type { Fetcher } from "../src/schedule/loe-client.ts";
import { updateSchedules } from "../src/schedule/update.ts";
import { fakeD1 } from "./fake-d1.ts";
import { scheduleHtml } from "./fixtures.ts";

vi.spyOn(console, "warn").mockImplementation(() => {});

const NOW = new Date("2026-12-13T12:00:00Z");
const OFF = "Електроенергії немає з 17:30 до 20:00.";

const item = (rawHtml: string) => () => Response.json({ rawHtml });

function loe(today: () => Response, tomorrow: () => Response = item("")): Fetcher {
  return async (url) => (url.endsWith("/238") ? today() : tomorrow());
}

function rows(sqlite: ReturnType<typeof fakeD1>["sqlite"]) {
  return {
    schedules: sqlite.prepare("SELECT date, source_updated_at, fetched_at, groups_json FROM schedules ORDER BY date").all() as any[],
    state: { ...sqlite.prepare("SELECT * FROM fetch_state").get() } as any,
  };
}

const good = item(scheduleHtml("13.12.2026", "14:01", { "6.1": OFF }));

describe("updateSchedules", () => {
  it("stores today and records success; an empty tomorrow is fine", async () => {
    const { db, sqlite } = fakeD1();
    await updateSchedules(db, loe(good), NOW);
    const { schedules, state } = rows(sqlite);
    expect(schedules.map((s) => s.date)).toEqual(["2026-12-13"]);
    expect(schedules[0].source_updated_at).toBe("2026-12-13 14:01");
    expect(JSON.parse(schedules[0].groups_json)["6.1"]).toEqual([{ from: "17:30", to: "20:00" }]);
    expect(state.last_success_at).toBe(NOW.toISOString());
    expect(state.last_error).toBeNull();
  });

  it("takes each date from the text", async () => {
    const { db, sqlite } = fakeD1();
    const tomorrow = item(scheduleHtml("14.12.2026", "14:00"));
    await updateSchedules(db, loe(good, tomorrow), NOW);
    expect(rows(sqlite).schedules.map((s) => s.date)).toEqual(["2026-12-13", "2026-12-14"]);
  });

  it.each([
    ["an HTTP error", () => new Response("no", { status: 500 }), "HTTP 500"],
    ["not JSON", () => new Response("<html>"), "item 238"],
    ["a different item", () => Response.json({ name: "x" }), "no rawHtml"],
    ["unreadable text", item("<p>Інше</p>"), "unparseable"],
    ["an old date", item(scheduleHtml("01.11.2026", "10:00")), "old date"],
  ])("keeps the good schedule after %s", async (_, response, text) => {
    const { db, sqlite } = fakeD1();
    await updateSchedules(db, loe(good), NOW);
    const before = rows(sqlite).schedules;
    const later = new Date("2026-12-13T12:10:00Z");
    await updateSchedules(db, loe(response), later);
    const { schedules, state } = rows(sqlite);
    expect(schedules).toEqual(before);
    expect(state.last_attempt_at).toBe(later.toISOString());
    expect(state.last_success_at).toBe(NOW.toISOString());
    expect(state.last_error).toContain(text);
  });

  it.each(["", "<p>&nbsp;</p>"])("calls an empty page %j empty, and keeps what is stored", async (html) => {
    const { db, sqlite } = fakeD1();
    await updateSchedules(db, loe(good), NOW);
    const before = rows(sqlite).schedules;
    const outcome = await updateSchedules(db, loe(item(html)), NOW);
    expect(outcome).toEqual({ status: "failed", reason: "empty" });
    expect(rows(sqlite).schedules).toEqual(before);
    expect(rows(sqlite).state.last_error).toContain("item 238: empty");
  });

  it("records a network failure with no earlier success", async () => {
    const { db, sqlite } = fakeD1();
    await updateSchedules(db, async () => { throw new Error("offline"); }, NOW);
    const { schedules, state } = rows(sqlite);
    expect(schedules).toEqual([]);
    expect(state.last_success_at).toBeNull();
    expect(state.last_error).toContain("offline");
  });

  it("does not replace a schedule with an older one", async () => {
    const { db, sqlite } = fakeD1();
    const older = item(scheduleHtml("13.12.2026", "09:00"));
    await updateSchedules(db, loe(good), NOW);
    await updateSchedules(db, loe(good, older), NOW);
    await updateSchedules(db, loe(older), NOW);
    expect(rows(sqlite).schedules[0].source_updated_at).toBe("2026-12-13 14:01");
  });

  it("notes unknown subqueues on success", async () => {
    const { db, sqlite } = fakeD1();
    const partial = item(scheduleHtml("13.12.2026", "14:01", { "2.1": "Щось нове." }));
    await updateSchedules(db, loe(partial), NOW);
    const { state } = rows(sqlite);
    expect(state.last_success_at).toBe(NOW.toISOString());
    expect(state.last_error).toContain("2.1");
  });
});
