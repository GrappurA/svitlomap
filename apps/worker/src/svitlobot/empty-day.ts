// Pure: at 00:01 Svitlobot fills a day nobody published with zeros, the same as a day without
// outages (docs/unpublished-hours-plan.md). Such a day is not a schedule unless a whole one was already held.
import type { ScheduleGroups } from "@svitlomap/shared";

/**
 * No subqueue has an outage. A subqueue still unknown does not make the rest a schedule: files
 * read while Svitlobot is filling them in are part zeros, part empty.
 */
export function hasNoOutages(groups: ScheduleGroups): boolean {
  return Object.values(groups).every((outages) => !outages?.length);
}

/**
 * Every subqueue is known. Half a day does not count: on 20.12.2026 Svitlobot published 6 of
 * Вінниця's 12 subqueues for the 21st, withdrew them at 23:42 and wrote zeros at 00:01.
 */
export function isWhole(groups: ScheduleGroups): boolean {
  return Object.values(groups).every((outages) => outages !== null);
}
