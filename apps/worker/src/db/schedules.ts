import { type ParsedSchedule, readGroups, type ScheduleGroups } from "@svitlomap/shared";

/** One city's copy for a date; Lviv's when no city is given. */
export async function loadSchedule(
  db: D1Database,
  date: string,
  city = "lviv",
): Promise<{ groups: ScheduleGroups; sourceUpdatedAt: string | null; fetchedAt: string } | null> {
  const row = await db
    .prepare("SELECT source_updated_at, fetched_at, groups_json FROM schedules WHERE city = ? AND date = ?")
    .bind(city, date)
    .first<{ source_updated_at: string | null; fetched_at: string; groups_json: string }>();
  const groups = row ? readGroups(row.groups_json) : null;
  return row && groups
    ? { groups, sourceUpdatedAt: row.source_updated_at, fetchedAt: row.fetched_at }
    : null;
}

/**
 * Never replaces a schedule with one that LOE dated earlier. A copy with no "as of" time replaces
 * a dated one only when it comes from today's item.
 */
export async function saveSchedule(
  db: D1Database,
  schedule: ParsedSchedule,
  fetchedAt: string,
  fromToday: boolean,
  city = "lviv",
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO schedules (city, date, source_updated_at, fetched_at, groups_json)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (city, date) DO UPDATE SET
         source_updated_at = excluded.source_updated_at,
         fetched_at = excluded.fetched_at,
         groups_json = excluded.groups_json
       WHERE (excluded.source_updated_at IS NULL AND ? = 1)
          OR schedules.source_updated_at IS NULL
          OR excluded.source_updated_at >= schedules.source_updated_at`,
    )
    .bind(city, schedule.date, schedule.sourceUpdatedAt, fetchedAt, JSON.stringify(schedule.groups), fromToday ? 1 : 0)
    .run();
}
