import type { PushSubscriptionData } from "@svitlomap/shared";
import { describe, expect, it, vi } from "vitest";
import {
  type AlertSteps, reconcile, turnOff, turnOn,
} from "../src/features/lines/alerts/alert-actions.ts";
import {
  type AlertEnv, alertBlocker, alertLine, type AlertRecords, alertState, EXPIRY_MS, isOutdated,
  keyBytes, parseRecords, RENEW_MS, sameKey, syncStep,
} from "../src/features/lines/alerts/alert-model.ts";
import { noticeText, PROBLEM_TEXTS } from "../src/features/lines/alerts/alert-text.ts";
import { lineNames } from "../src/features/lines/line-names.ts";
import { parseLines, type SavedLine } from "../src/features/lines/line-model.ts";
import { type AlertPostResult, readAlertRefusal, readPushKey } from "../src/state/alert-api.ts";

const line: SavedLine = {
  id: "a", name: "Дім", label: "вул. Х, 1", subqueues: ["1.1"], point: { lat: 49.8, lon: 24 },
};
const sub: PushSubscriptionData = { endpoint: "https://push/1", p256dh: "p", auth: "s" };
const OK: AlertPostResult = { ok: true };
const refused = (problem: "offline" | "failed" | "rate_limited" | "push_failed"): AlertPostResult =>
  ({ ok: false, problem });

const NOW = Date.parse("2026-12-14T10:00:00Z");
const on = (endpoint = sub.endpoint, at = NOW) => ({ endpoint, at });
const open = { endpoint: null, at: NOW };

function steps(records: AlertRecords = {}, over: Partial<AlertSteps> = {}) {
  const held = { records };
  const made: AlertSteps = {
    device: () => "d",
    permission: () => "granted",
    now: () => NOW,
    outdated: async () => false,
    key: async () => "k",
    subscribe: async () => sub,
    existing: async () => sub,
    post: vi.fn(async () => OK),
    off: vi.fn(async () => OK),
    lines: () => [line],
    records: () => held.records,
    save: (next) => { held.records = next; return true; },
    ...over,
  };
  return { ...made, held };
}

describe("saved line point", () => {
  it("is kept when good and dropped, not the line, when damaged or missing", () => {
    expect(parseLines(JSON.stringify([line]))).toEqual([line]);
    for (const point of [undefined, null, 5, { lat: "1", lon: 2 }, { lat: 200, lon: 2 }, { lat: 1 }]) {
      const [read] = parseLines(JSON.stringify([{ ...line, point }]));
      expect(read?.id).toBe("a");
      expect(read?.point).toBeUndefined();
    }
  });

  it("goes to the server without the name or address", () => {
    expect(alertLine(line)).toEqual({ id: "a", lat: 49.8, lon: 24, subqueues: ["1.1"], city: "lviv" });
    expect(alertLine({ ...line, point: null }))
      .toEqual({ id: "a", lat: null, lon: null, subqueues: ["1.1"], city: "lviv" });
    expect(alertLine({ ...line, city: "vinnytsia" }).city).toBe("vinnytsia");
    expect(alertLine({ ...line, city: "test" }).city).toBe("lviv"); // the test city shows Lviv
    expect(lineNames([line])).toEqual({ a: "Дім" });
  });
});

describe("alert records and rules", () => {
  it("reads damaged storage safely", () => {
    for (const text of [null, "{", "[1]", "3", "null"]) expect(parseRecords(text)).toEqual({});
    const records = parseRecords('{"a":{"endpoint":"https://x","at":5},"b":5}');
    expect(records).toEqual({ a: { endpoint: "https://x", at: 5 }, b: { endpoint: null, at: null } });
    expect([alertState(records, "a"), alertState(records, "b"), alertState(records, "c")])
      .toEqual(["on", "unconfirmed", "off"]);
  });

  it("says why alerts are unavailable", () => {
    const env: AlertEnv = {
      secure: true, iosBrowser: false, supported: true, permission: "default", online: true,
    };
    const ask = (over: Partial<AlertEnv>, key: string | null = "k", count = 0) =>
      alertBlocker({ env: { ...env, ...over }, key, count, outdated: false });
    expect(ask({})).toBeNull();
    expect(ask({ secure: false, supported: false })).toBe("insecure");
    expect(ask({ iosBrowser: true, supported: false })).toBe("ios_install");
    expect(ask({ supported: false })).toBe("unsupported");
    expect(ask({ permission: "denied" })).toBe("denied");
    expect(ask({ online: false })).toBe("offline");
    expect(ask({}, null)).toBe("no_key");
    expect(ask({}, "k", 5)).toBe("limit");
    expect(alertBlocker({ env, key: "k", count: 0, outdated: true }))
      .toBe("old_worker");
  });

  it("knows an old service worker, not a first install", () => {
    const w = {};
    expect(isOutdated({ active: w, waiting: null, installing: null })).toBe(false);
    expect(isOutdated({ active: w, waiting: w, installing: null })).toBe(true);
    expect(isOutdated({ active: w, waiting: null, installing: w })).toBe(true);
    expect(isOutdated({ active: null, waiting: null, installing: w })).toBe(false);
  });

  it("decides what to do at start", () => {
    const base = {
      record: on("e1"), now: NOW, sendable: true, permission: "granted" as const, endpoint: "e1",
      serverReached: true,
    };
    expect(syncStep(base)).toBe("keep");
    expect(syncStep({ ...base, now: NOW + RENEW_MS - 1 })).toBe("keep");
    expect(syncStep({ ...base, now: NOW + RENEW_MS })).toBe("renew");
    expect(syncStep({ ...base, now: NOW - 1 })).toBe("renew");
    expect(syncStep({ ...base, now: NOW + EXPIRY_MS })).toBe("expired");
    expect(syncStep({ ...base, record: open, now: NOW + EXPIRY_MS })).toBe("expired");
    expect(syncStep({ ...base, endpoint: "e2" })).toBe("send");
    expect(syncStep({ ...base, record: open })).toBe("send");
    expect(syncStep({ ...base, endpoint: null })).toBe("drop");
    expect(syncStep({ ...base, endpoint: null, serverReached: false })).toBe("unsure");
    expect(syncStep({ ...base, permission: "default" })).toBe("drop");
    expect(syncStep({ ...base, sendable: false })).toBe("drop");
  });

  it("reads the server key", () => {
    expect(readPushKey({ key: "abc" })).toBe("abc");
    expect(readPushKey({ key: null })).toBeNull();
    expect(readPushKey({})).toBeUndefined();
    const bytes = keyBytes("-_8B");
    expect([...bytes]).toEqual([251, 255, 1]);
    expect(sameKey(bytes.buffer, bytes)).toBe(true);
    expect(sameKey(null, bytes)).toBe(false);
  });
});

describe("turnOn and turnOff", () => {
  it("is on once the server accepts", async () => {
    const s = steps();
    expect(await turnOn(line, s)).toBeNull();
    expect(s.held.records).toEqual({ a: on() });
  });

  it("sends nothing without permission, key, subscription or storage", async () => {
    const cases: [Partial<AlertSteps>, string][] = [
      [{ permission: () => "default" }, "permission"],
      [{ outdated: async () => true }, "old_worker"],
      [{ key: async () => null }, "no_key"],
      [{ key: async () => undefined }, "offline"],
      [{ subscribe: async () => null }, "subscribe"],
      [{ save: () => false }, "storage"],
    ];
    for (const [over, problem] of cases) {
      const s = steps({}, over);
      expect(await turnOn(line, s)).toBe(problem);
      expect(s.post).not.toHaveBeenCalled();
    }
  });

  it("stays off after a refusal and unconfirmed after a lost answer", async () => {
    const no = steps({}, { post: async () => refused("rate_limited") });
    expect(await turnOn(line, no)).toBe("rate_limited");
    expect(no.held.records).toEqual({});
    const lost = steps({}, { post: async () => refused("offline") });
    expect(await turnOn(line, lost)).toBe("offline");
    expect(lost.held.records).toEqual({ a: open });
  });

  it("stays off, with its own message, when the test push did not arrive", async () => {
    expect(readAlertRefusal({ error: "push_failed" })).toBe("push_failed");
    expect(readAlertRefusal({ error: "rate_limited" })).toBe("rate_limited");
    expect(readAlertRefusal({ error: "other" })).toBe("failed");
    const s = steps({}, { post: async () => refused("push_failed") });
    expect(await turnOn(line, s)).toBe("push_failed");
    expect(s.held.records).toEqual({});
    expect(PROBLEM_TEXTS.push_failed).toBe("Не вдалося увімкнути сповіщення. Спробуйте ще раз.");
  });

  it("is off only when the server confirms", async () => {
    const s = steps({ a: on() }, { off: async () => refused("offline") });
    expect(await turnOff("a", s)).toBe("offline");
    expect(s.held.records).toEqual({ a: on() });
    const done = steps({ a: on() });
    expect(await turnOff("a", done)).toBeNull();
    expect(done.held.records).toEqual({});
  });
});

describe("reconcile", () => {
  const yesterday = NOW - RENEW_MS;

  it("sends a confirmed line at most once a day, and a new subscription at once", async () => {
    const same = steps({ a: on() });
    expect(await reconcile(same)).toEqual({ a: null });
    expect(same.post).not.toHaveBeenCalled();
    for (const record of [on(sub.endpoint, yesterday), on("old")]) {
      const s = steps({ a: record });
      expect(await reconcile(s)).toEqual({ a: null });
      expect(s.post).toHaveBeenCalledTimes(1);
      expect(s.held.records).toEqual({ a: on() });
    }
  });

  it("never sends a line that is off", async () => {
    const s = steps();
    expect(await reconcile(s)).toEqual({});
    expect(s.post).not.toHaveBeenCalled();
  });

  it("undoes a re-send if the line was turned off meanwhile", async () => {
    const s = steps({ a: on("old") }, {
      post: async () => { s.save({}); return OK; },
    });
    await reconcile(s);
    expect(s.held.records).toEqual({});
    expect(s.off).toHaveBeenCalledWith({ device: "d", lineId: "a" });
  });

  it("keeps a line on, with the date it ends, when a daily re-send fails", async () => {
    for (const problem of ["offline", "rate_limited"] as const) {
      const record = on(sub.endpoint, yesterday);
      const s = steps({ a: record }, { post: async () => refused(problem) });
      const notices = await reconcile(s);
      expect(notices).toEqual({ a: { kind: "not_renewed", until: yesterday + EXPIRY_MS } });
      expect(s.held.records).toEqual({ a: record });
      expect(noticeText(notices["a"]!)).toContain("12.01");
    }
  });

  it("shows off after 30 days without confirmation, even with no connection", async () => {
    const s = steps({ a: on(sub.endpoint, NOW - EXPIRY_MS) }, {
      key: async () => undefined, off: async () => refused("offline"),
    });
    expect(await reconcile(s)).toEqual({ a: { kind: "expired" } });
    expect(s.held.records).toEqual({});
    expect(s.post).not.toHaveBeenCalled();
  });

  it("makes no subscription while the service worker is old", async () => {
    const subscribe = vi.fn(async () => sub);
    const s = steps({ a: on() }, { outdated: async () => true, subscribe });
    expect(await reconcile(s)).toEqual({ a: { kind: "old_worker" } });
    const lost = steps({ a: on() }, {
      outdated: async () => true, subscribe, existing: async () => null,
    });
    expect(await reconcile(lost)).toEqual({ a: { kind: "unconfirmed" } });
    expect(subscribe).not.toHaveBeenCalled();
  });

  it("turns off what cannot work", async () => {
    const cases: Partial<AlertSteps>[] = [
      { permission: () => "denied" }, { subscribe: async () => null },
      { lines: () => [] }, { post: async () => refused("rate_limited") },
    ];
    for (const over of cases) {
      const s = steps({ a: on("old") }, over);
      expect(await reconcile(s)).toEqual({ a: { kind: "turned_off" } });
      expect(s.held.records).toEqual({});
    }
  });

  it("does not claim on or off without an answer", async () => {
    const cases: Partial<AlertSteps>[] = [
      { post: async () => refused("offline") }, { post: async () => refused("push_failed") },
      { key: async () => undefined, existing: async () => null },
      { permission: () => "denied", off: async () => refused("offline") },
    ];
    for (const over of cases) {
      const s = steps({ a: on("old") }, over);
      expect(await reconcile(s)).toEqual({ a: { kind: "unconfirmed" } });
      expect(s.held.records).toEqual({ a: open });
    }
  });
});
