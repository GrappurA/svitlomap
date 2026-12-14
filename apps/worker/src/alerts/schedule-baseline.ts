// Pure: stored LinePeriods[] fingerprints of schedule pushes, read back and merged.
import type { LinePeriods, Outage, Warned } from "@svitlomap/shared";
import type { SentRow } from "../db/schedule-sent.ts";

const isOutage = (value: unknown): value is Outage =>
  typeof (value as Outage)?.from === "string" && typeof (value as Outage)?.to === "string";

/** A stored fingerprint; damaged data reads as no lines (nothing counts as a change). */
export function readPeriods(text: string): LinePeriods[] {
  try {
    const data: unknown = JSON.parse(text);
    if (!Array.isArray(data)) return [];
    return data.flatMap((line): LinePeriods[] => {
      const periods: unknown = line?.periods;
      if (typeof line?.lineId !== "string") return [];
      if (periods === null) return [{ lineId: line.lineId, periods: null }];
      return Array.isArray(periods) && periods.every(isOutage)
        ? [{ lineId: line.lineId, periods }] : [];
    });
  } catch {
    return [];
  }
}

/** The new baseline: the current periods, keeping the old ones of a line now unknown. */
export function mergePeriods(
  old: readonly LinePeriods[], current: readonly LinePeriods[],
): LinePeriods[] {
  return current.map((line) => ({
    lineId: line.lineId,
    periods: line.periods ?? old.find((o) => o.lineId === line.lineId)?.periods ?? null,
  }));
}

export const warningKey = (date: string, lineId: string, at: string) => `${date}|${lineId}|${at}`;

/** Warnings already sent to a device, as `dueWarnings` takes them. */
export function readWarned(rows: readonly SentRow[]): Warned[] {
  return rows.flatMap((row): Warned[] => {
    if (row.kind !== "warning") return [];
    const lineId = row.key.split("|")[1];
    try {
      const { from, to } = JSON.parse(row.fingerprint) as { from: unknown; to: unknown };
      return lineId && typeof from === "number" && typeof to === "number"
        ? [{ lineId, from, to }] : [];
    } catch {
      return [];
    }
  });
}
