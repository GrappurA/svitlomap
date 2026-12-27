import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import code from "../public/push-handler.js?raw";
import { NAMES_CACHE, NAMES_URL } from "../src/features/lines/line-names.ts";

type Listener = (event: unknown) => void;

function load(names: Record<string, string>, windows: { focus(): unknown }[] = []) {
  const listeners: Record<string, Listener> = {};
  const self = {
    addEventListener: (type: string, listener: Listener) => { listeners[type] = listener; },
    registration: { showNotification: vi.fn(async (_title: string, _options: object) => {}) },
    clients: { matchAll: async () => windows, openWindow: vi.fn(async () => {}) },
  };
  const caches = {
    open: async (cache: string) => ({
      match: async (url: string) => (cache === NAMES_CACHE && url === NAMES_URL
        ? new Response(JSON.stringify(names)) : undefined),
    }),
  };
  new Function("self", "caches", code)(self, caches);
  const fire = async (type: string, event: object) => {
    let done: unknown;
    listeners[type]!({ ...event, waitUntil: (work: unknown) => { done = work; } });
    await done;
  };
  return { self, fire };
}

const message = { type: "return", lineId: "a", subqueue: "3.1", at: "2026-12-14T10:00:00Z" };
const push = (value: unknown) => ({ data: { json: () => value } });

describe("push handler", () => {
  it("names the line and says people reported it", async () => {
    const { self, fire } = load({ a: "Дім" });
    await fire("push", push(message));
    expect(self.registration.showNotification).toHaveBeenCalledWith(
      "Світло повернулось",
      expect.objectContaining({ body: "Дім: люди повідомляють, що світло є (черга 3.1)" }),
    );
  });

  it("works for an unknown line", async () => {
    const { self, fire } = load({});
    await fire("push", push(message));
    expect(self.registration.showNotification.mock.calls[0]![1]).toMatchObject({
      body: "За вашою адресою люди повідомляють, що світло є (черга 3.1)",
    });
  });

  it("says the group where a city counts groups", async () => {
    const { self, fire } = load({ a: "Дім" });
    await fire("push", push({ ...message, subqueue: "4.2", group: 8 }));
    expect(self.registration.showNotification.mock.calls[0]![1]).toMatchObject({
      body: "Дім: люди повідомляють, що світло є (група 8)",
    });
  });

  it("says alerts are on for the test push of a new address", async () => {
    const { self, fire } = load({ a: "Дім" });
    await fire("push", push({ type: "welcome" }));
    expect(self.registration.showNotification)
      .toHaveBeenCalledWith("Сповіщення увімкнено", expect.objectContaining({ tag: "welcome" }));
  });

  it("does not claim power for an unreadable message", async () => {
    const { self, fire } = load({});
    await fire("push", push({ type: "other" }));
    await fire("push", { data: null });
    expect(self.registration.showNotification.mock.calls.map(([title]) => title))
      .toEqual(["SvitloMap", "SvitloMap"]);
  });

  it("focuses the open app, or opens it", async () => {
    const focus = vi.fn();
    const open = load({}, [{ focus }]);
    await open.fire("notificationclick", { notification: { close() {} } });
    expect(focus).toHaveBeenCalled();
    const closed = load({});
    await closed.fire("notificationclick", { notification: { close() {} } });
    expect(closed.self.clients.openWindow).toHaveBeenCalledWith("/");
  });

  describe("schedule messages", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-14T15:00:00Z")); // 17:00 in Kyiv
    });
    afterEach(() => vi.useRealTimers());
    const names = { a: "Дім", b: "Робота" };
    const shown = async (value: unknown, known: Record<string, string> = names) => {
      const { self, fire } = load(known);
      await fire("push", push(value));
      return self.registration.showNotification.mock.calls[0]! as
        [string, { body: string; data: unknown; tag: string }];
    };
    const day = [{ from: "08:00", to: "12:00" }, { from: "16:00", to: "20:00" }];
    const lines = [{ lineId: "a", periods: day }, { lineId: "b", periods: [] }];

    it("lists tomorrow's periods per line", async () => {
      const [title, options] = await shown({ type: "tomorrow", date: "2026-12-15", lines });
      expect(title).toBe("Графік на завтра");
      expect(options.body).toBe("Дім 08:00–12:00, 16:00–20:00 · Робота без відключень");
      expect(options.data).toEqual({ date: expect.any(String) });
    });

    it("says nothing is planned, or the schedule is unknown", async () => {
      const empty = [{ lineId: "a", periods: [] }, { lineId: "b", periods: [] }];
      expect((await shown({ type: "tomorrow", date: "d", lines: empty }, {}))[1].body)
        .toBe("Завтра відключень не заплановано");
      expect((await shown({ type: "tomorrow", date: "d", lines: [{ lineId: "a", periods: null }] }))[1].body)
        .toBe("Дім графік невідомий");
    });

    it("says today when it arrives after midnight", async () => {
      vi.setSystemTime(new Date("2026-12-14T22:10:00Z")); // 00:10 on the 15th
      const empty = [{ lineId: "a", periods: [] }];
      const [title, options] = await shown({ type: "tomorrow", date: "2026-12-15", lines: empty });
      expect(title).toBe("Графік на сьогодні");
      expect(options.body).toBe("Сьогодні відключень не заплановано");
    });

    it("marks a changed tomorrow", async () => {
      const [title, options] = await shown({ type: "tomorrow_changed", date: "d", lines });
      expect(title).toBe("Графік на завтра змінено");
      expect(options.body).toContain("Дім 08:00–12:00");
      expect(options.data).toEqual({ date: expect.any(String) });
    });

    it("warns with the end of each outage", async () => {
      const [title, options] = await shown({
        type: "warning", date: "d", at: "14:00",
        lines: [{ lineId: "a", until: "17:30", nextDay: false }, { lineId: "b", until: "03:00", nextDay: true }],
      });
      expect(title).toBe("О 14:00 вимкнуть");
      expect(options.body).toBe("Дім до 17:30 · Робота до 03:00 завтра");
      expect(options.data).toEqual({ date: expect.any(String) });
    });

    it("lists the new remaining periods of changed lines", async () => {
      const [title, options] = await shown({
        type: "today_changed", date: "d", lines: [{ lineId: "a", periods: [{ from: "16:00", to: "20:00" }] }],
      });
      expect(title).toBe("Графік на сьогодні змінено");
      expect(options.body).toBe("Дім 16:00–20:00");
      expect(options.data).toEqual({ date: expect.any(String) });
    });

    it("gives each change push a tag of its own, so it alerts again", async () => {
      const today = { type: "today_changed", date: "2026-12-17", lines: [{ lineId: "a", periods: [] }] };
      expect((await shown({ ...today, count: 2 }))[1].tag).toBe("today-changed-2026-12-17-2");
      expect((await shown({ ...today, count: 3 }))[1].tag).toBe("today-changed-2026-12-17-3");
      expect((await shown({ type: "tomorrow_changed", date: "2026-12-18", lines, count: 2 }))[1].tag)
        .toBe("tomorrow-changed-2026-12-18-2");
      expect((await shown({ type: "tomorrow", date: "2026-12-18", lines }))[1].tag).toBe("tomorrow-2026-12-18");
    });

    it("words hours published today as today's, with a tag of their own", async () => {
      vi.setSystemTime(new Date("2026-12-15T10:00:00Z"));
      const message = { type: "tomorrow", date: "2026-12-15", lines };
      const [title, options] = await shown({ ...message, count: 1 });
      expect(title).toBe("Графік на сьогодні");
      expect(options.tag).toBe("tomorrow-2026-12-15-1"); // not the evening push's «невідомий»
      expect((await shown(message))[1].tag).toBe("tomorrow-2026-12-15");
    });

    it("keeps the old tags for a message without a usable count", async () => {
      const today = { type: "today_changed", date: "d", lines: [{ lineId: "a", periods: [] }] };
      expect((await shown(today))[1].tag).toBe("today-changed-d");
      expect((await shown({ ...today, count: "2" }))[1].tag).toBe("today-changed-d");
      expect((await shown({ type: "tomorrow_changed", date: "d", lines }))[1].tag).toBe("tomorrow-d");
    });

    it("skips lines without a name, and falls back to a generic text", async () => {
      const [, some] = await shown({ type: "tomorrow", date: "d", lines }, { a: "Дім" });
      expect(some.body).toBe("Дім 08:00–12:00, 16:00–20:00");
      const [title, none] = await shown({ type: "tomorrow", date: "d", lines }, {});
      expect(title).toBe("Графік на завтра");
      expect(none.body).toBe("Є графік на завтра. Відкрийте застосунок.");
    });

    it("does not show a malformed schedule message as a schedule", async () => {
      const [title] = await shown({ type: "warning", date: "d", at: "x", lines: [] });
      expect(title).toBe("SvitloMap");
    });

    it("opens the day it is about, judged at the tap", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-15T21:30:00Z")); // 23:30 in Kyiv
      try {
        const post = vi.fn();
        const focus = vi.fn();
        const open = load({}, [{ focus, postMessage: post } as never]);
        await open.fire("notificationclick", { notification: { close() {}, data: { date: "2026-12-16" } } });
        expect(post).toHaveBeenCalledWith({ type: "svitlomap-open-lines", day: "tomorrow" });
        expect(focus).toHaveBeenCalled();
        const closed = load({});
        await closed.fire("notificationclick", { notification: { close() {}, data: { date: "2026-12-15" } } });
        expect(closed.self.clients.openWindow).toHaveBeenCalledWith("/?lines=today");
        // After midnight, a push about the 16th is about today.
        vi.setSystemTime(new Date("2026-12-15T22:30:00Z"));
        const later = load({});
        await later.fire("notificationclick", { notification: { close() {}, data: { date: "2026-12-16" } } });
        expect(later.self.clients.openWindow).toHaveBeenCalledWith("/?lines=today");
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
