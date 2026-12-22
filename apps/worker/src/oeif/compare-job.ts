// Temporary (docs/frankivsk-official-hours-plan.md, step 2): the power company's own hours next to
// the Svitlobot copy that users see. Only writes table oeif_compare; never throws.
import { kyivDate, oeifGroups, oeifUpdatedAt } from "@svitlomap/shared";
import { type CompareRow, saveCompare } from "../db/oeif-compare.ts";
import { loadSchedule } from "../db/schedules.ts";
import type { Fetcher } from "../schedule/loe-client.ts";
import { nextDate } from "../schedule/next-date.ts";
import { readOeif } from "./client.ts";
import { matchGroups } from "./match.ts";

export const OEIF_CITY = "ivano-frankivsk";

const message = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

async function compareRows(db: D1Database, fetcher: Fetcher, today: string): Promise<CompareRow[]> {
  const { answers, raw } = await readOeif(fetcher);
  const rows: CompareRow[] = [];
  for (const day of [today, nextDate(today)]) {
    const stored = await loadSchedule(db, day, OEIF_CITY);
    const groups = oeifGroups(answers, day);
    const { matches, summary } = matchGroups(stored?.groups ?? null, groups);
    rows.push({
      day, summary, error: null,
      svitlobotUpdatedAt: stored?.sourceUpdatedAt ?? null,
      svitlobot: stored ? JSON.stringify(stored.groups) : null,
      oeifUpdatedAt: oeifUpdatedAt(answers, day),
      oeif: JSON.stringify(groups),
      raw: JSON.stringify(raw),
      matches: JSON.stringify(matches),
    });
  }
  return rows;
}

/** A failed read is one row for today with the error, so the share of good runs can be counted. */
const failedRow = (day: string, error: string): CompareRow => ({
  day, error, summary: "error", svitlobotUpdatedAt: null, svitlobot: null, oeifUpdatedAt: null,
  oeif: null, raw: null, matches: null,
});

export async function compareOeif(db: D1Database, fetcher: Fetcher, now: Date): Promise<void> {
  const today = kyivDate(now);
  try {
    const rows = await compareRows(db, fetcher, today)
      .catch((cause) => [failedRow(today, message(cause))]);
    for (const row of rows) await saveCompare(db, row, now.toISOString());
  } catch (cause) {
    console.error("oeif compare", message(cause));
  }
}
