// Pushes through the queue: grouping, delivery, a group delivered twice, failures and late ones.
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendSchedulePushes } from "../src/alerts/schedule-push.ts";
import { deliverPushes } from "../src/push/deliver.ts";
import { type PushGroup, PUSHES_PER_GROUP } from "../src/push/queue.ts";
import { NOW } from "./setup-api.ts";
import { ENDPOINT, outageThenReturn, withAlert } from "./setup-alerts.ts";
import { groups, kyiv, off, setupSchedulePush, TODAY, TOMORROW } from "./setup-schedule-push.ts";

afterEach(() => vi.restoreAllMocks());

const AT = kyiv("14:00");
const answer = (status: number) => async () => new Response(null, { status });

/** A queue that only remembers what was put in it. */
function fakeQueue() {
  const waiting: PushGroup[] = [];
  const sendBatch = vi.fn(async (messages: Iterable<{ body: PushGroup }>) => {
    // As in the real queue, what comes out is a JSON copy.
    for (const { body } of messages) waiting.push(JSON.parse(JSON.stringify(body)));
  });
  return { waiting, sendBatch, queue: { sendBatch } as unknown as Queue<PushGroup> };
}

async function planned(phones: number) {
  const api = setupSchedulePush();
  for (let n = 0; n < phones; n++) api.addLine(`h${n}`, "A", ["1.1"], `${ENDPOINT}${n}`);
  api.store(TODAY, groups(), AT);
  api.store(TOMORROW, groups({ "1.1": [off("08:00", "12:00")] }), AT);
  const { queue, ...rest } = fakeQueue();
  api.env.PUSHES = queue;
  const plan = (at = AT) => sendSchedulePushes(api.db, api.fetch, api.env, at);
  const deliver = (group: PushGroup, at = AT) => deliverPushes(api.env, api.fetch, group, at);
  await plan();
  return { ...api, ...rest, plan, deliver };
}

describe("pushes through the queue", () => {
  it("queues small groups and sends nothing itself", async () => {
    const api = await planned(2 * PUSHES_PER_GROUP + 1);
    expect(api.fetch).not.toHaveBeenCalled();
    expect(api.waiting.map((group) => group.length)).toEqual([PUSHES_PER_GROUP, PUSHES_PER_GROUP, 1]);
    for (const group of api.waiting) await api.deliver(group);
    expect(api.fetch).toHaveBeenCalledTimes(2 * PUSHES_PER_GROUP + 1);
    expect(new Set(api.fetch.mock.calls.map(([url]) => url)).size).toBe(2 * PUSHES_PER_GROUP + 1);
  });

  it("does not queue a push again while it waits", async () => {
    const api = await planned(1);
    await api.plan(kyiv("14:10"));
    expect(api.waiting).toHaveLength(1);
  });

  it("sends a group delivered twice only once", async () => {
    const api = await planned(3);
    await api.deliver(api.waiting[0]!);
    await api.deliver(api.waiting[0]!);
    expect(api.fetch).toHaveBeenCalledTimes(3);
    expect(api.sent("tomorrow").map((row) => [row.sent_count, row.claim])).toEqual(
      [[1, null], [1, null], [1, null]]);
  });

  it("undoes only the failed pushes, and a later run queues them again", async () => {
    const api = await planned(3);
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.replyWith(answer(201));
    api.fetch.mockImplementationOnce(answer(503));
    await api.deliver(api.waiting[0]!);
    expect(api.sent("tomorrow")).toHaveLength(2);
    await api.plan(kyiv("14:10"));
    expect(api.waiting[1]).toHaveLength(1);
    // The first group again: its failed push has no claim any more, so nothing goes twice.
    await api.deliver(api.waiting[0]!);
    expect(api.fetch).toHaveBeenCalledTimes(3);
  });

  it("drops a push whose time has passed, without sending it later", async () => {
    const api = await planned(1);
    await api.deliver(api.waiting[0]!, kyiv("00:00", TOMORROW));
    expect(api.fetch).not.toHaveBeenCalled();
  });

  it("undoes the claims when the queue takes nothing", async () => {
    const api = await planned(0);
    api.addLine("h", "A", ["1.1"]);
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.sendBatch.mockRejectedValueOnce(new Error("queue down"));
    await api.plan();
    expect(api.sent("tomorrow")).toEqual([]);
    await api.plan(kyiv("14:10"));
    expect(api.waiting).toHaveLength(1);
  });

  it("throws before sending when the database is down, so the queue retries", async () => {
    const api = await planned(1);
    const down = { batch: async () => { throw new Error("db down"); }, prepare: api.db.prepare.bind(api.db) };
    const env = { ...api.env, DB: down as unknown as D1Database };
    await expect(deliverPushes(env, api.fetch, api.waiting[0]!, AT)).rejects.toThrow("db down");
    expect(api.fetch).not.toHaveBeenCalled();
    await api.deliver(api.waiting[0]!);
    expect(api.fetch).toHaveBeenCalledTimes(1);
  });

  it("carries return alerts too", async () => {
    const api = await withAlert();
    const { queue, waiting } = fakeQueue();
    api.env.PUSHES = queue;
    await outageThenReturn(api);
    expect(api.fetch).not.toHaveBeenCalled();
    expect(waiting).toHaveLength(1);
    api.replyWith(answer(503));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await deliverPushes(api.env, api.fetch, waiting[0]!, NOW);
    expect(api.table("alert_sent")).toEqual([]);
  });
});
