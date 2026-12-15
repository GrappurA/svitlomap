import { afterEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../src/env.ts";
import { feedbackEmail, replyAddress } from "../src/feedback/email.ts";
import { handleRequest } from "../src/http/router.ts";
import { fakeD1 } from "./fake-d1.ts";

const NOW = new Date("2026-12-14T12:00:00.000Z");
const TO = "owner@example.com";
const message = { device: "00000000-0000-4000-8000-000000000001", text: "Дякую", contact: null };

afterEach(() => vi.restoreAllMocks());

function setup(send = vi.fn(async (_email: unknown) => ({ messageId: "1" })), to: string | null = TO) {
  const { db, sqlite } = fakeD1();
  const jobs: Promise<unknown>[] = [];
  const env = { DB: db, EMAIL: { send }, ...(to && { FEEDBACK_TO: to }) } as unknown as Env;
  const post = async (body: unknown) => {
    const response = await handleRequest(new Request("https://x.test/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.5" },
      body: JSON.stringify(body),
    }), env, NOW, { waitUntil: (job) => { jobs.push(job); }, fetch });
    return response.status;
  };
  const stored = () => sqlite.prepare("SELECT * FROM feedback").all().length;
  return { send, post, stored, settle: () => Promise.all(jobs) };
}

describe("feedback email", () => {
  it("carries the text, the contact and Kyiv time", () => {
    const email = feedbackEmail({ text: "Рядок 1\nРядок 2", contact: "@me" }, TO, NOW);
    expect(email).toMatchObject({ to: TO, from: { email: "reviews@svitlomap.online" } });
    expect(email.text).toContain("Рядок 1\nРядок 2");
    expect(email.text).toContain("Контакт: @me");
    expect(email.text).toContain("14:00");
    expect(email).not.toHaveProperty("replyTo");
  });

  it("replies to the person only when the contact is one email address", () => {
    expect(replyAddress("some.one+x@mail.example.com")).toBe("some.one+x@mail.example.com");
    for (const contact of [
      null, "@me", "+380501234567", "a@b", "a@b.com, c@d.com", "пишіть на a@b.com", "a..b@c.com",
    ]) expect(replyAddress(contact)).toBeUndefined();
  });

  it("is sent once for a stored message", async () => {
    const { send, post, settle } = setup();
    expect(await post({ ...message, contact: "a@b.com" })).toBe(201);
    await settle();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[0]).toMatchObject({ to: TO, replyTo: "a@b.com" });
  });

  it("is not sent for a refused message or over the daily cap", async () => {
    const { send, post, settle } = setup();
    expect(await post({ ...message, text: " " })).toBe(400);
    for (let i = 0; i < 5; i++) await post(message);
    expect(await post(message)).toBe(429);
    await settle();
    expect(send).toHaveBeenCalledTimes(5);
  });

  it("is off without an address; the message is still stored", async () => {
    const { send, post, stored, settle } = setup(undefined, null);
    expect(await post(message)).toBe(201);
    await settle();
    expect(send).not.toHaveBeenCalled();
    expect(stored()).toBe(1);
  });

  it("keeps the message when sending fails, and logs only the code", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failed = Object.assign(new Error(`${TO} refused`), { code: "E_RECIPIENT_NOT_ALLOWED" });
    const { post, stored, settle } = setup(vi.fn(async () => { throw failed; }));
    expect(await post(message)).toBe(201);
    await settle();
    expect(stored()).toBe(1);
    expect(log.mock.calls).toEqual([["feedback email failed:", "E_RECIPIENT_NOT_ALLOWED"]]);
  });
});
