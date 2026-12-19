// Pure rules for return alerts on saved lines: what is stored, when the switch is unavailable,
// and what to do with an alert when the app starts.
import { ALERT_LIMITS, type AlertLine } from "@svitlomap/shared";
import { dataCityOf } from "../../../city-data/current-city.ts";
import { lineCity } from "../line-city.ts";
import type { SavedLine } from "../line-model.ts";

/** A line without an entry has alerts off. */
export interface AlertRecord {
  endpoint: string | null;  // the one the server confirmed; null: it may hold the line, unconfirmed
  at: number | null;        // ms of the last confirmation, or of the first try without one
}
export type AlertRecords = Record<string, AlertRecord>;
export type AlertState = "off" | "on" | "unconfirmed";
export type Permission = "granted" | "denied" | "default";

/** A confirmed line is sent again after this long, so the server does not delete it. */
export const RENEW_MS = 24 * 60 * 60_000;
/** The server deletes a line not sent for this long. */
export const EXPIRY_MS = ALERT_LIMITS.expiryMs;

function readRecord(value: unknown): AlertRecord {
  // A damaged value still says the server may hold this line, so it stays as unconfirmed.
  const { endpoint, at } = (value ?? {}) as Record<string, unknown>;
  return {
    endpoint: typeof endpoint === "string" && endpoint ? endpoint : null,
    at: typeof at === "number" && Number.isFinite(at) ? at : null,
  };
}

export function parseRecords(text: string | null): AlertRecords {
  let data: unknown;
  try {
    data = JSON.parse(text ?? "{}");
  } catch {
    return {};
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
  return Object.fromEntries(Object.entries(data).map(([id, value]) => [id, readRecord(value)]));
}

export function alertState(records: AlertRecords, id: string): AlertState {
  const record = Object.hasOwn(records, id) ? records[id] : undefined;
  if (!record) return "off";
  return record.endpoint === null ? "unconfirmed" : "on";
}

export function withoutRecord(records: AlertRecords, id: string): AlertRecords {
  const next = { ...records };
  delete next[id];
  return next;
}

/** The record of a line whose house was just marked: due now, so the next sync sends the new
 *  point. If that fails the line stays on, and every later sync tries again. */
export function dueNow(record: AlertRecord, now: number): AlertRecord {
  return { ...record, at: record.at === null ? null : Math.min(record.at, now - RENEW_MS) };
}

/** What is sent to the server; the name and address stay here. Without a building the point is
 *  null: schedule pushes only, no return alerts. `city`: whose schedule its pushes use. */
export function alertLine(line: SavedLine): AlertLine {
  const { id, point, subqueues } = line;
  return { id, lat: point?.lat ?? null, lon: point?.lon ?? null, subqueues, city: dataCityOf(lineCity(line)) };
}

export interface AlertEnv {
  secure: boolean;
  iosBrowser: boolean;       // iPhone or iPad, not opened from the home screen
  supported: boolean;
  permission: Permission;
  online: boolean;
}

export type Blocker =
  | "insecure" | "ios_install" | "unsupported" | "old_worker" | "denied"
  | "offline" | "no_key" | "limit";

/** Why alerts cannot be turned on; null when they can. `key` is undefined while not known. */
export function alertBlocker(input: {
  env: AlertEnv; key: string | null | undefined; count: number;
  outdated: boolean;
}): Blocker | null {
  const { env, key, count, outdated } = input;
  if (!env.secure) return "insecure";
  if (env.iosBrowser) return "ios_install";
  if (!env.supported) return "unsupported";
  if (outdated) return "old_worker";
  if (env.permission === "denied") return "denied";
  if (!env.online) return "offline";
  if (key === null) return "no_key";
  if (count >= ALERT_LIMITS.linesPerDevice) return "limit";
  return null;
}

/** An active service worker with a newer one behind it may be one that cannot show pushes.
 *  A first install has no active one yet. */
export function isOutdated(worker: {
  active: unknown; waiting: unknown; installing: unknown;
}): boolean {
  return Boolean(worker.active && (worker.waiting || worker.installing));
}

/**
 * expired: the server has deleted it by now, so it is off. renew: send again, it is due.
 * keep: nothing to do. send: POST the line again. drop: turn it off on the server.
 * unsure: nothing can be done now, and it must not be shown as on.
 */
export type SyncStep = "expired" | "keep" | "send" | "renew" | "drop" | "unsure";

export function syncStep(input: {
  record: AlertRecord;
  now: number;
  sendable: boolean;         // the line still exists
  permission: Permission;
  endpoint: string | null;   // this phone's subscription now
  serverReached: boolean;    // whether the push key request got an answer
}): SyncStep {
  const age = input.record.at === null ? null : input.now - input.record.at;
  if (age !== null && age >= EXPIRY_MS) return "expired";
  if (!input.sendable || input.permission !== "granted") return "drop";
  if (input.endpoint === null) return input.serverReached ? "drop" : "unsure";
  if (input.record.endpoint !== input.endpoint) return "send";
  // A time in the future means the phone's clock was moved: send, which sets it right.
  return age !== null && age >= 0 && age < RENEW_MS ? "keep" : "renew";
}

/** The server's base64url VAPID key as bytes, for pushManager.subscribe. */
export function keyBytes(key: string): Uint8Array<ArrayBuffer> {
  const base64 = key.replace(/-/g, "+").replace(/_/g, "/");
  const text = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}

export function sameKey(held: ArrayBuffer | null | undefined, wanted: Uint8Array): boolean {
  if (!held) return false;
  const bytes = new Uint8Array(held);
  return bytes.length === wanted.length && bytes.every((byte, i) => byte === wanted[i]);
}
