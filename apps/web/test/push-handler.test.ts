import { describe, expect, it, vi } from "vitest";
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
      body: "За вашою лінією люди повідомляють, що світло є (черга 3.1)",
    });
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
});
