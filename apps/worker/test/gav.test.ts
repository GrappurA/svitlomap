// The ГАВ warning: the channel's page read in the city's run, stored and served.
import type { GavAnswer } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { watchCity } from "../src/city-watch.ts";
import { handleRequest } from "../src/http/router.ts";
import { fakeD1 } from "./fake-d1.ts";
import lvivPage from "./fixtures/tg-lviv.html?raw";
import poltavaPage from "./fixtures/tg-poltava.html?raw";

/** Kyiv 09:30 on 23.12: ГАВ began at 08:40, its end is not posted yet. */
const NOW = new Date("2026-12-23T07:30:00Z");
const before = (page: string) => page.slice(0, page.lastIndexOf('<div class="tgme_widget_message_wrap'));

function setup() {
  const { db } = fakeD1();
  const fetched: string[] = [];
  const watch = (city: string, now: Date, page: string | number) => watchCity(city, db, async (url) => {
    fetched.push(String(url));
    return typeof page === "number" ? new Response("no", { status: page }) : new Response(page);
  }, now);
  const get = async (city: string, now: Date) => {
    const response = await handleRequest(new Request(`http://x/api/gav?city=${city}`), { DB: db }, now);
    return { status: response.status, body: (await response.json()) as GavAnswer };
  };
  return { watch, get, fetched };
}

afterEach(() => vi.restoreAllMocks());

describe("the ГАВ warning", () => {
  it("reads one page a run and serves what is on, then its end", async () => {
    const t = setup();
    await t.watch("poltava", NOW, before(poltavaPage));
    expect(t.fetched).toEqual(["https://t.me/s/poltavaOE"]);
    expect((await t.get("poltava", NOW)).body).toEqual({
      fetchedAt: NOW.toISOString(),
      alerts: [{ kind: "gav", since: "2026-12-23 08:40", groups: [1, 2, 3, 4, 5], postId: 4734,
        expiresAt: "2026-12-23T14:55:27.000Z" }],
    });
    const later = new Date("2026-12-23T08:30:00Z");
    await t.watch("poltava", later, poltavaPage);
    expect((await t.get("poltava", later)).body.alerts).toEqual([]);
  });

  it("a failed or unreadable page keeps the last state, with its old time", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const t = setup();
    await t.watch("poltava", NOW, before(poltavaPage));
    await t.watch("poltava", new Date("2026-12-23T07:40:00Z"), 429);
    await t.watch("poltava", new Date("2026-12-23T07:50:00Z"), "<html>try later</html>");
    const { body } = await t.get("poltava", new Date("2026-12-23T07:50:00Z"));
    expect(body.fetchedAt).toBe(NOW.toISOString());
    expect(body.alerts).toHaveLength(1);
  });

  it("Львів's real notice warns, and other cities have none", async () => {
    const t = setup();
    const morning = new Date("2026-11-20T07:00:00Z");
    await t.watch("lviv", morning, lvivPage);
    expect((await t.get("lviv", morning)).body.alerts)
      .toMatchObject([{ kind: "gav", since: "2026-11-20 07:44", postId: 3023 }]);
    await t.watch("vinnytsia", morning, lvivPage);
    expect(t.fetched.filter((url) => url.includes("t.me"))).toHaveLength(1);
    expect((await t.get("vinnytsia", morning)).status).toBe(404);
    expect((await t.get("poltava", morning)).body).toEqual({ fetchedAt: null, alerts: [] });
  });
});
