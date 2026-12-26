// What a city's run reads besides the hours: ГАВ warnings and outages by address. Never throws:
// a failed read keeps the old copy, which the app drops after an hour.
import { updateGav } from "./gav/job.ts";
import { HOE_CITY, updateHoeOutages } from "./hoe/job.ts";
import type { Fetcher } from "./schedule/loe-client.ts";

export async function watchCity(city: string, db: D1Database, fetcher: Fetcher, now: Date): Promise<void> {
  try {
    if (city === "lviv" || city === "poltava") await updateGav(city, db, fetcher, now);
    if (city === HOE_CITY) await updateHoeOutages(db, fetcher, now);
  } catch (cause) {
    console.error("city watch", city, cause instanceof Error ? cause.message : "error");
  }
}
