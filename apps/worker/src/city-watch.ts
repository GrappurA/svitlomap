// What a city's run reads besides the hours: ГАВ warnings and outages by address. Never throws:
// a failed read keeps the old copy, which the app drops after an hour, and stops no other read.
import { updateGav } from "./gav/job.ts";
import { HOE_CITY, updateHoeOutages } from "./hoe/job.ts";
import { updateLoeOutages } from "./loe/job.ts";
import type { Fetcher } from "./schedule/loe-client.ts";

export async function watchCity(city: string, db: D1Database, fetcher: Fetcher, now: Date): Promise<void> {
  const attempt = async (what: string, read: () => Promise<void>) => {
    try {
      await read();
    } catch (cause) {
      console.error("city watch", city, what, cause instanceof Error ? cause.message : "error");
    }
  };
  if (city === "lviv" || city === "poltava") await attempt("gav", () => updateGav(city, db, fetcher, now));
  if (city === "lviv") await attempt("outages", () => updateLoeOutages(db, fetcher, now));
  if (city === HOE_CITY) await attempt("outages", () => updateHoeOutages(db, fetcher, now));
}
