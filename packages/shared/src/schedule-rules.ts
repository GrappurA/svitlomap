// Pure status rules. When in doubt the answer is unknown (null), never "power on".
import { KYIV_ZONE } from "./kyiv.ts";
import type { ScheduleGroups } from "./schedule-parse.ts";
import { SUBQUEUES } from "./subqueues.ts";
import type { Outage, Subqueue, SubqueueSchedule } from "./types.ts";

export const STALE_AFTER_MS = 60 * 60 * 1000;

const KYIV_DATE = new Intl.DateTimeFormat("en-US", {
  timeZone: KYIV_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** YYYY-MM-DD of this moment in Kyiv. */
export function kyivDate(now: Date): string {
  const parts = Object.fromEntries(KYIV_DATE.formatToParts(now).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** Whether a schedule date is yesterday, today or tomorrow in Kyiv. */
export function isCurrentDate(date: string, now: Date): boolean {
  const days = (Date.parse(date) - Date.parse(kyivDate(now))) / 86_400_000;
  return Math.abs(days) <= 1;
}

export function isStale(lastSuccessAt: string | null, now: Date): boolean {
  if (lastSuccessAt === null) return true;
  const age = now.getTime() - Date.parse(lastSuccessAt);
  return !(age <= STALE_AFTER_MS); // an unreadable time counts as stale
}

function isOutageList(value: unknown): value is Outage[] {
  return Array.isArray(value) && value.every(
    (o) => typeof o?.from === "string" && typeof o?.to === "string",
  );
}

/** Reads stored groups_json; damaged data becomes unknown. */
export function readGroups(json: string): ScheduleGroups | null {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const record = data as Record<string, unknown>;
  return Object.fromEntries(
    SUBQUEUES.map((group) => [group, isOutageList(record[group]) ? record[group] : null]),
  ) as ScheduleGroups;
}

export function subqueueSchedules(
  subqueues: Subqueue[],
  groups: ScheduleGroups | null,
): SubqueueSchedule[] {
  return [...subqueues].sort().map((subqueue) => ({
    subqueue,
    outages: groups?.[subqueue] ?? null,
  }));
}
