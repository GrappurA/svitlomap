// One round of one city: read its company's lists, send them to the app.
import { kyivDate } from "@svitlomap/shared";
import { readPoeRows } from "../../apps/worker/src/poe/client.ts";
import { readVoeRows } from "../../apps/worker/src/voe/client.ts";

/** Whose lists only a home connection gets, and how each is read. */
export const SOURCES = { vinnytsia: readVoeRows, poltava: readPoeRows } as const;
export type SourceCity = keyof typeof SOURCES;

export interface Round { city: SourceCity; app: string; key: string; now: Date; fetcher: typeof fetch }

export async function runOnce({ city, app, key, now, fetcher }: Round): Promise<string> {
  const rows = await SOURCES[city](fetcher as never, kyivDate(now));
  const response = await fetcher(`${app}/api/outages?city=${city}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    // A Worker from before Полтава takes any `rows` for Вінниця's, so another city's have their own name.
    body: JSON.stringify(city === "vinnytsia" ? { rows } : { streetRows: rows }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`the app answered HTTP ${response.status}`);
  const { open, houses, placed, unchanged } = await response.json() as Record<string, unknown>;
  return unchanged ? `${open} open, nothing new` : `${open} open, ${placed} of ${houses} houses on the map`;
}
