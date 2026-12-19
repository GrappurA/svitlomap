// The Вінниця run: Svitlobot «only if changed», stored per city, the owner emailed once a day.
import { readFileSync } from "node:fs";
import { SUBQUEUES } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { runCron, VINNYTSIA_CRON } from "../src/cron.ts";
import { fakeD1 } from "./fake-d1.ts";

const FILES = Object.fromEntries(SUBQUEUES.map((g) => [g, readFileSync(
  new URL(`../../../packages/shared/test/fixtures/vinnytsia/svitlobot-${g}.json`, import.meta.url),
  "utf8")]));
const NOW = new Date("2026-12-17T10:00:00Z"); // Kyiv 12:00; the files hold 14-20 Dec
const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

function setup() {
  const { db, sqlite } = fakeD1();
  const calls: { url: string; etag: string | null }[] = [];
  const sent: { subject: string; text: string }[] = [];
  let down = false;
  const fetcher = async (url: string, init: RequestInit) => {
    const etag = new Headers(init.headers).get("if-none-match");
    calls.push({ url, etag });
    if (down) return new Response("no", { status: 503 });
    const group = url.split("/").pop()!.replace(".json", "");
    const tag = `"e-${group}"`;
    if (etag === tag) return new Response(null, { status: 304 });
    return new Response(FILES[group], { headers: { etag: tag } });
  };
  const env = {
    DB: db, FEEDBACK_TO: "owner@example.com",
    EMAIL: { send: async (m: { subject: string; text: string }) => void sent.push(m) },
  } as any;
  const run = (now: Date) => runCron(env, fetcher, now, VINNYTSIA_CRON);
  const rows = () => sqlite.prepare(
    "SELECT city, date, source_updated_at AS s, fetched_at AS f, groups_json AS g FROM schedules ORDER BY date",
  ).all() as any[];
  const state = () => sqlite.prepare("SELECT * FROM city_fetch_state").get() as any;
  return { run, rows, state, calls, sent, setDown: (v: boolean) => { down = v; } };
}

describe("the Вінниця hours run", () => {
  it("stores today and tomorrow as Вінниця's, with Svitlobot's time in Kyiv", async () => {
    const t = setup();
    await t.run(NOW);
    expect(t.rows().map((r) => [r.city, r.date, r.s])).toEqual([
      ["vinnytsia", "2026-12-17", "2026-12-18 19:46"], ["vinnytsia", "2026-12-18", "2026-12-18 19:46"],
    ]);
    expect(JSON.parse(t.rows()[0].g)["1.1"]).toEqual(expect.any(Array));
    expect(t.calls).toHaveLength(12);
    expect(t.calls.every((c) => c.etag === null)).toBe(true);
    expect(t.state()).toMatchObject({ fail_count: 0, last_error: null });
  });

  it("asks only if changed next time, and a 304 keeps the copies fresh", async () => {
    const t = setup();
    await t.run(NOW);
    t.calls.length = 0;
    await t.run(later(10));
    expect(t.calls).toHaveLength(12);
    expect(t.calls.every((c) => c.etag?.startsWith('"e-'))).toBe(true);
    expect(t.rows().every((r) => r.f === later(10).toISOString())).toBe(true);
  });

  it("reads everything again on a new day", async () => {
    const t = setup();
    await t.run(NOW);
    t.calls.length = 0;
    await t.run(new Date("2026-12-18T10:00:00Z"));
    expect(t.calls.every((c) => c.etag === null)).toBe(true);
    expect(t.rows().map((r) => r.date)).toEqual(["2026-12-17", "2026-12-18", "2026-12-19"]);
  });

  it("emails the owner once after an hour of failures, then not again that day", async () => {
    const t = setup();
    await t.run(NOW);
    t.setDown(true);
    for (let n = 1; n <= 5; n++) await t.run(later(10 * n));
    expect(t.sent).toHaveLength(0);
    await t.run(later(60));
    expect(t.sent).toHaveLength(1);
    expect(t.sent[0]!.subject).toContain("Світлобот");
    expect(t.sent[0]!.text).toContain("HTTP 503");
    await t.run(later(70));
    expect(t.sent).toHaveLength(1);
    expect(t.state()).toMatchObject({ fail_count: 7, alarm_day: "2026-12-17" });
    expect(t.rows()).toHaveLength(2); // the old copies stay
    t.setDown(false);
    await t.run(later(80));
    expect(t.state()).toMatchObject({ fail_count: 0, failing_since: null });
  });

  it("never touches Lviv's copy", async () => {
    const t = setup();
    await t.run(NOW);
    expect(t.rows().some((r) => r.city === "lviv")).toBe(false);
  });
});
