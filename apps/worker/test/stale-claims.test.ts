// Audit fix F4: claims the queue never settled are undone by the cron, and planned again.
import { afterEach, describe, expect, it, vi } from "vitest";
import migration from "../migrations/0006_stale_claims.sql?raw";
import { sendSchedulePushes } from "../src/alerts/schedule-push.ts";
import { undoStaleClaims } from "../src/db/stale-claims.ts";
import { deliverPushes } from "../src/push/deliver.ts";
import type { PushGroup } from "../src/push/queue.ts";
import { fakeD1 } from "./fake-d1.ts";
import { ENDPOINT } from "./setup-alerts.ts";
import { groups, kyiv, off, setupSchedulePush, TODAY, TOMORROW } from "./setup-schedule-push.ts";

afterEach(() => vi.restoreAllMocks());

const AT = kyiv("14:00");

/** One phone with a tomorrow push planned at 14:00 and waiting in a queue that never delivers. */
async function lostGroup() {
  const api = setupSchedulePush();
  api.addLine("h0", "A", ["1.1"], `${ENDPOINT}0`);
  api.store(TODAY, groups(), AT);
  api.store(TOMORROW, groups({ "1.1": [off("08:00", "12:00")] }), AT);
  const waiting: PushGroup[] = [];
  api.env.PUSHES = { sendBatch: async (messages: Iterable<{ body: PushGroup }>) => {
    for (const { body } of messages) waiting.push(JSON.parse(JSON.stringify(body)));
  } } as unknown as Queue<PushGroup>;
  const plan = (at: Date) => sendSchedulePushes(api.db, api.fetch, api.env, at);
  await plan(AT);
  return { ...api, waiting, plan };
}

describe("undoStaleClaims", () => {
  it("undoes a claim held 16 minutes, and the next run queues the push again", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const api = await lostGroup();
    expect(api.waiting).toHaveLength(1);
    expect(await undoStaleClaims(api.db, kyiv("14:16"))).toBe(1);
    expect(console.log).toHaveBeenCalledWith("claims undone: 1");
    await api.plan(kyiv("14:16"));
    expect(api.waiting).toHaveLength(2);
    expect(api.waiting[1]).toHaveLength(1);
  });

  it("leaves a claim held 14 minutes", async () => {
    const api = await lostGroup();
    expect(await undoStaleClaims(api.db, kyiv("14:14"))).toBe(0);
    await api.plan(kyiv("14:14"));
    expect(api.waiting).toHaveLength(1);
  });

  it("never touches a settled record", async () => {
    const api = await lostGroup();
    await deliverPushes(api.env, api.fetch, api.waiting[0]!, AT);
    const before = api.sent("tomorrow");
    expect(before.map((row) => row.claim)).toEqual([null]);
    expect(await undoStaleClaims(api.db, kyiv("16:00"))).toBe(0);
    expect(api.sent("tomorrow")).toEqual(before);
  });

  it("sends nothing when the old group arrives after the undo", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const api = await lostGroup();
    await undoStaleClaims(api.db, kyiv("14:16"));
    await deliverPushes(api.env, api.fetch, api.waiting[0]!, kyiv("14:17"));
    expect(api.fetch).not.toHaveBeenCalled();
  });

  it("restores a return alert record to its time before the claim, or removes a new one", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const { db, sqlite } = fakeD1();
    const insert = sqlite.prepare(`INSERT INTO alert_sent
      (device_hash, line_id, subqueue, sent_at, prev_sent_at, claim) VALUES (?, 'A', '1.1', ?, ?, ?)`);
    insert.run("old", "2026-12-20T10:00:00.000Z", "2026-12-19T10:00:00.000Z", "c1");
    insert.run("new", "2026-12-20T10:00:00.000Z", null, "c2");
    insert.run("fresh", "2026-12-20T10:10:00.000Z", null, "c3");
    insert.run("done", "2026-12-20T09:00:00.000Z", null, null);
    expect(await undoStaleClaims(db, new Date("2026-12-20T10:20:00.000Z"))).toBe(2);
    expect(sqlite.prepare("SELECT device_hash, sent_at, prev_sent_at, claim FROM alert_sent ORDER BY 1").all()
      .map((row) => ({ ...row }))).toEqual([
      { device_hash: "done", sent_at: "2026-12-20T09:00:00.000Z", prev_sent_at: null, claim: null },
      { device_hash: "fresh", sent_at: "2026-12-20T10:10:00.000Z", prev_sent_at: null, claim: "c3" },
      { device_hash: "old", sent_at: "2026-12-19T10:00:00.000Z", prev_sent_at: null, claim: null },
    ]);
  });

  it("uses the partial indexes", () => {
    const { sqlite } = fakeD1();
    const plan = (sql: string) => sqlite.prepare(`EXPLAIN QUERY PLAN ${sql}`).all("x")
      .map((row) => String(row.detail)).join(" ");
    expect(plan("DELETE FROM alert_sent WHERE claim IS NOT NULL AND sent_at < ?1 AND prev_sent_at IS NULL"))
      .toContain("alert_sent_claimed");
    expect(plan("DELETE FROM schedule_sent WHERE claim IS NOT NULL AND sent_at < ?1 AND prev_count IS NULL"))
      .toContain("schedule_sent_claimed");
  });
});

describe("migration 0006", () => {
  const indexSql = (sqlite: ReturnType<typeof fakeD1>["sqlite"], name: string) =>
    String((sqlite.prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
      .get(name) as any)?.sql).replace(/\s+/g, " ");

  it("gives the same indexes as the fresh schema, and can run twice", () => {
    const fresh = fakeD1().sqlite;
    const old = fakeD1().sqlite;
    old.exec("DROP INDEX alert_sent_claimed; DROP INDEX schedule_sent_claimed;");
    old.exec(migration);
    old.exec(migration);
    for (const name of ["alert_sent_claimed", "schedule_sent_claimed"]) {
      expect(indexSql(old, name)).toEqual(indexSql(fresh, name));
    }
  });
});
