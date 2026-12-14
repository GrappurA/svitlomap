import { describe, expect, it } from "vitest";
import { FEEDBACK_LIMITS } from "@svitlomap/shared";
import { deleteOldData } from "../src/db/cleanup.ts";
import { handleRequest } from "../src/http/router.ts";
import { fakeD1 } from "./fake-d1.ts";

const NOW = new Date("2026-12-14T12:00:00.000Z");
const device = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function setup() {
  const { db, sqlite } = fakeD1();
  const send = (body: unknown, ip = "203.0.113.5", now = NOW) =>
    handleRequest(new Request("https://x.test/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify(body),
    }), { DB: db }, now);
  const rows = () => sqlite.prepare("SELECT * FROM feedback").all().map((row) => ({ ...row }));
  return { db, send, rows };
}

const message = (over: object = {}) =>
  ({ device: device(1), text: "Карта не відкрилась", contact: null, ...over });

describe("POST /api/feedback", () => {
  it("stores the cleaned text and contact, and nothing about the sender", async () => {
    const { send, rows } = setup();
    const response = await send(message({ text: "  перший\r\n\u001b[2Jдругий ", contact: " @me " }));
    expect(response.status).toBe(201);
    expect(rows()).toEqual([
      { id: 1, text: "перший\n [2Jдругий", contact: "@me", created_at: NOW.toISOString() },
    ]);
  });

  it("accepts the longest Cyrillic message", async () => {
    const { send } = setup();
    const text = "ї".repeat(FEEDBACK_LIMITS.textMax);
    expect((await send(message({ text, contact: "є".repeat(100) }))).status).toBe(201);
  });

  it.each([
    { text: "   " }, { text: "a".repeat(1001) }, { text: 5 }, { contact: 7 },
    { contact: "a".repeat(101) }, { device: "nope" }, { extra: 1 },
  ])("refuses %o", async (over) => {
    const { send, rows } = setup();
    expect((await send(message(over))).status).toBe(400);
    expect(rows()).toEqual([]);
  });

  it("limits a device and an IP address per day", async () => {
    const { send, rows } = setup();
    for (let i = 0; i < FEEDBACK_LIMITS.devicePerDay; i++) await send(message());
    expect((await send(message())).status).toBe(429);
    for (let n = 2; rows().length < FEEDBACK_LIMITS.ipPerDay; n++) {
      expect((await send(message({ device: device(n) }))).status).toBe(201);
    }
    expect((await send(message({ device: device(99) }))).status).toBe(429);
  });

  it("is deleted by the cron after 90 days", async () => {
    const { db, send, rows } = setup();
    await send(message());
    await deleteOldData(db, new Date(NOW.getTime() + FEEDBACK_LIMITS.keepMs - 1000));
    expect(rows()).toHaveLength(1);
    await deleteOldData(db, new Date(NOW.getTime() + FEEDBACK_LIMITS.keepMs + 1000));
    expect(rows()).toEqual([]);
  });
});
