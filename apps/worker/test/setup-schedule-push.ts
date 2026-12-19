// Schedule pushes on top of the alert setup: stored schedules, phones with lines, a cron run and
// the decrypted pushes it sent.
import { type Outage, type Subqueue, SUBQUEUES } from "@svitlomap/shared";
import { sendSchedulePushes } from "../src/alerts/schedule-push.ts";
import { decryptPush, ENDPOINT, setupAlerts, SUBSCRIPTION } from "./setup-alerts.ts";

export const TODAY = "2026-12-13";
export const TOMORROW = "2026-12-14";

/** A Kyiv wall-clock time in December (UTC+2). */
export const kyiv = (time: string, date = TODAY) => new Date(`${date}T${time}:00+02:00`);

/** Every subqueue known; those not given have no outages. */
export const groups = (outages: Partial<Record<Subqueue, Outage[] | null>> = {}) =>
  JSON.stringify(Object.fromEntries(SUBQUEUES.map((g) => [g, g in outages ? outages[g] : []])));

export const off = (from: string, to: string): Outage => ({ from, to });

export function setupSchedulePush() {
  const api = setupAlerts();
  const store = (date: string, json: string, fetchedAt: Date, city = "lviv") =>
    api.sqlite.prepare("INSERT OR REPLACE INTO schedules (city, date, source_updated_at, fetched_at, groups_json) VALUES (?, ?, ?, ?, ?)")
      .run(city, date, `${date} 10:00`, fetchedAt.toISOString(), json);
  /** One saved line with alerts on; no building unless a position is given. */
  const addLine = (
    device: string, lineId: string, subqueues: Subqueue[], endpoint = ENDPOINT,
    position: [number, number] | [null, null] = [null, null], city = "lviv",
  ) => api.sqlite.prepare("INSERT INTO alerts (device_hash, line_id, lat, lon, subqueues, endpoint, p256dh, auth, created_at, confirmed_at, city) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 't', 't', ?)")
    .run(device, lineId, position[0], position[1], JSON.stringify(subqueues), endpoint,
      SUBSCRIPTION.p256dh, SUBSCRIPTION.auth, city);
  let seen = 0;
  /** Runs the sender at `at` and returns what it pushed (decrypted) with each TTL. */
  const run = async (at: Date) => {
    await sendSchedulePushes(api.db, api.fetch, api.env, at);
    const calls = api.fetch.mock.calls.slice(seen);
    seen = api.fetch.mock.calls.length;
    return Promise.all(calls.map(async ([, init]): Promise<Record<string, any>> => ({
      ...(await decryptPush(init.body as Uint8Array<ArrayBuffer>)) as object,
      ttl: Number((init.headers as Record<string, string>).ttl),
    })));
  };
  const sent = (kind?: string) => (api.table("schedule_sent") as any[])
    .filter((row) => !kind || row.kind === kind);
  return { ...api, store, addLine, run, sent };
}
