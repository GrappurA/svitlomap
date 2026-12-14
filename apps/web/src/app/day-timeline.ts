// Pure: the rest of today as periods with and without power, from what is true now.
import { joinPeriods, kyivMinutes, type Outage } from "@svitlomap/shared";

export interface DayPeriod { on: boolean; text: string }

const END_OF_DAY = 24 * 60;

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** Outages that have not ended, touching ones joined, earliest first. */
function ahead(outages: readonly Outage[], at: number): Outage[] {
  const joined: Outage[] = [];
  const sorted = [...outages].sort((a, b) => toMinutes(a.from) - toMinutes(b.from));
  for (const { from, to } of sorted) {
    const last = joined.at(-1);
    if (last && toMinutes(from) <= toMinutes(last.to)) {
      if (toMinutes(to) > toMinutes(last.to)) last.to = to;
    } else joined.push({ from, to });
  }
  return joined.filter(({ to }) => toMinutes(to) > at);
}

export function dayPeriods(outages: readonly Outage[], now: Date): DayPeriod[] {
  const at = kyivMinutes(now);
  const periods: DayPeriod[] = [];
  let end: string | null = null; // where the last listed outage ends
  for (const { from, to } of ahead(outages, at)) {
    const started = toMinutes(from) <= at;
    if (!started) {
      periods.push({ on: true, text: end ? `світло є ${end}–${from}` : `світло є до ${from}` });
    }
    periods.push({
      on: false, text: started ? `відключення до ${to}` : `відключення ${from}–${to}`,
    });
    end = to;
  }
  if (end === null) return [{ on: true, text: "світло є, до кінця доби без відключень" }];
  if (toMinutes(end) < END_OF_DAY) periods.push({ on: true, text: `світло є з ${end}` });
  return periods;
}

/** The whole day, from 00:00 to 24:00, as alternating periods with and without power. */
export function wholeDayPeriods(outages: readonly Outage[]): DayPeriod[] {
  const joined = joinPeriods(outages);
  if (!joined.length) return [{ on: true, text: "світло є, відключень не заплановано" }];
  const periods: DayPeriod[] = [];
  let end = "00:00";
  for (const { from, to } of joined) {
    if (toMinutes(from) > toMinutes(end)) periods.push({ on: true, text: `світло є ${end}–${from}` });
    periods.push({ on: false, text: `відключення ${from}–${to}` });
    end = to;
  }
  if (toMinutes(end) < END_OF_DAY) periods.push({ on: true, text: `світло є ${end}–24:00` });
  return periods;
}
