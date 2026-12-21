// Alerts on top of the report setup: push keys, a background that can be awaited, a fake push
// service, and a receiver that can decrypt what was pushed (RFC 8291 test keys).
import { expect, vi } from "vitest";
import type { Env } from "../src/env.ts";
import { handleRequest } from "../src/http/router.ts";
import { type Bytes, concat, fromBase64url, utf8 } from "../src/push/base64url.ts";
import { importPrivate, newVapidKeys } from "../src/push/keys.ts";
import { NOW } from "./setup-api.ts";
import { BUILDING, DEVICE, minutes, OTHER, PHONE, setupReports } from "./setup-reports.ts";

export const ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc";
const UA_PRIVATE = "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94";
export const SUBSCRIPTION = {
  endpoint: ENDPOINT,
  p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
};
export const LINE = { id: "m1abc-x7y8z9", lat: 49.84, lon: 24.03, subqueues: ["1.1"] };

export const alertBody = (extra: Record<string, unknown> = {}) =>
  ({ device: DEVICE, subscription: SUBSCRIPTION, line: LINE, ...extra });

const VAPID = await newVapidKeys();
export const VAPID_ENV = {
  VAPID_PUBLIC_KEY: VAPID.publicKey, VAPID_PRIVATE_KEY: VAPID.privateKey,
  VAPID_SUBJECT: "mailto:admin@example.com",
};

type PushReply = () => Promise<Response>;

export function setupAlerts({ keys = true } = {}) {
  const api = setupReports();
  const env: Env = { DB: api.db, ...(keys ? VAPID_ENV : {}) };
  const tasks: Promise<unknown>[] = [];
  let reply: PushReply = async () => new Response(null, { status: 201 });
  const fetch = vi.fn((_url: string, _init: RequestInit) => reply());
  const background = { waitUntil: (task: Promise<unknown>) => void tasks.push(task), fetch };
  // Sign-ups use their own push service, so the test push of a new address (audit F3) is not
  // counted with the pushes a test is about.
  let welcomeReply: PushReply = async () => new Response(null, { status: 201 });
  const welcomeFetch = vi.fn((_url: string, _init: RequestInit) => welcomeReply());
  const signUpBackground = { ...background, fetch: welcomeFetch };

  const call = async (path: string, body: unknown, { ip = "203.0.113.5", now = NOW } = {}) => {
    const request = new Request(`https://x${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
    const response = await handleRequest(
      request, env, now, path === "/api/alerts" ? signUpBackground : background);
    return { status: response.status, body: (await response.json()) as any };
  };
  const get = (path: string) => handleRequest(new Request(`https://x${path}`), env, NOW);
  /** Waits for everything the requests left running. */
  const settle = async () => {
    while (tasks.length) await tasks.shift();
  };
  const replyWith = (next: PushReply) => void (reply = next);
  const welcomeWith = (next: PushReply) => void (welcomeReply = next);
  return {
    ...api, env, call, get, fetch, background, tasks, settle, replyWith, welcomeFetch, welcomeWith,
  };
}

export const THIRD = "3c2b1a09-8f7e-4d6c-9b5a-493827160504";
export const TARGET = { ...BUILDING, subqueues: ["1.1"] };

type Api = ReturnType<typeof setupAlerts>;

export const report = (
  api: Api, device: string, value: string, at: Date, target: unknown = TARGET,
) =>
  api.call("/api/reports", { device, phone: PHONE, value, target }, { now: at });

/** Two devices say «немає» an hour before `at`, then two say «є» up to `at`. */
export async function outageThenReturn(api: Api, at = NOW) {
  await report(api, DEVICE, "off", minutes(at, -60));
  await report(api, OTHER, "off", minutes(at, -55));
  await report(api, DEVICE, "on", minutes(at, -5));
  await report(api, OTHER, "on", at);
  await api.settle();
}

export async function withAlert(options?: { keys?: boolean }) {
  const api = setupAlerts(options);
  expect((await api.call("/api/alerts", alertBody({ device: THIRD }))).status).toBe(201);
  return api;
}

/** Decrypts an aes128gcm body sent to SUBSCRIPTION, as the browser would. */
export async function decryptPush(body: Bytes): Promise<unknown> {
  const salt = body.slice(0, 16);
  const idLength = body[20]!;
  const senderPublic = body.slice(21, 21 + idLength);
  const record = body.slice(21 + idLength);
  const uaPublic = fromBase64url(SUBSCRIPTION.p256dh)!;
  const privateKey = await importPrivate(UA_PRIVATE, uaPublic, "ECDH");
  const sender = await crypto.subtle.importKey(
    "raw", senderPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: sender }, privateKey, 256));
  const hkdf = async (s: Bytes, ikm: Bytes, info: Bytes, n: number) => new Uint8Array(
    await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: s, info },
      await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));
  const ikm = await hkdf(fromBase64url(SUBSCRIPTION.auth)!, ecdh,
    concat(utf8("WebPush: info\0"), uaPublic, senderPublic), 32);
  const cek = await hkdf(salt, ikm, utf8("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, utf8("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
  const plain = new Uint8Array(
    await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, record));
  if (plain.at(-1) !== 2) throw new Error("not a last record");
  return JSON.parse(new TextDecoder().decode(plain.slice(0, -1)));
}
