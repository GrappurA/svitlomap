// One round: read VOE's lists, send them to the app.
import { kyivDate } from "@svitlomap/shared";
import { readVoeRows } from "../../apps/worker/src/voe/client.ts";

export interface Round { app: string; key: string; now: Date; fetcher: typeof fetch }

export async function runOnce({ app, key, now, fetcher }: Round): Promise<string> {
  const rows = await readVoeRows(fetcher as never, kyivDate(now));
  const response = await fetcher(`${app}/api/outages`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ rows }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`the app answered HTTP ${response.status}`);
  const { open, houses, placed, unchanged } = await response.json() as Record<string, unknown>;
  return unchanged ? `${open} open, nothing new` : `${open} open, ${placed} of ${houses} houses on the map`;
}
