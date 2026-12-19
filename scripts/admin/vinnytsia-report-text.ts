// Pure: the summary of the Вінниця comparison table (vinnytsia-compare-report.ts,
// docs/vinnytsia-compare-plan.md). Self-contained so Node can run it without the shared package.

export interface ReportRow {
  day: string;
  checked_at: string;
  last_seen_at: string;
  summary: string;
  matches: string;
  svitlobot: string | null;
  svitlolive: string | null;
  error: string | null;
}

export const REPORT_SQL = `SELECT day, checked_at, last_seen_at, summary, matches, svitlobot, svitlolive,
  error FROM vinnytsia_compare ORDER BY day, id`;

export const STOP_AFTER_DAYS = 3;
const RUN_MS = 15 * 60_000;
const AGREE = new Set(["same", "rounding"]);

const KYIV = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit",
});
export const kyivDay = (iso: string) => KYIV.format(new Date(iso));

type Outage = { from: string; to: string };
const periods = (list: Outage[] | null | undefined) =>
  list == null ? "not published" : list.length ? list.map((o) => `${o.from}-${o.to}`).join(", ")
    : "no outages";

/** Hours each summary held while the day was today, e.g. "differ 10.5 h, same 1.3 h". */
function hoursAsToday(rows: readonly ReportRow[], day: string): string {
  const hours = new Map<string, number>();
  for (const row of rows) {
    if (kyivDay(row.last_seen_at) !== day) continue;
    const ms = Date.parse(row.last_seen_at) - Date.parse(row.checked_at) + RUN_MS;
    hours.set(row.summary, (hours.get(row.summary) ?? 0) + ms / 3_600_000);
  }
  return [...hours].map(([summary, h]) => `${summary} ${h.toFixed(1)} h`).join(", ") || "not seen as today";
}

/** The day's last row, with its differing subqueues spelled out. */
function dayLines(rows: readonly ReportRow[], day: string): string[] {
  const last = rows[rows.length - 1]!;
  const errors = rows.filter((r) => r.error).length;
  const lines = [`${day}  end: ${last.summary}  as today: ${hoursAsToday(rows, day)}  rows ${rows.length}`
    + (errors ? `, with errors ${errors}` : "")];
  if (last.error) lines.push(`  error: ${last.error}`);
  const matches = JSON.parse(last.matches) as Record<string, string>;
  const bot = last.svitlobot ? JSON.parse(last.svitlobot) as Record<string, Outage[] | null> : {};
  const live = last.svitlolive ? JSON.parse(last.svitlolive) as Record<string, Outage[] | null> : {};
  for (const [group, match] of Object.entries(matches)) {
    if (match !== "differ" && match !== "one_missing") continue;
    lines.push(`  ${group} ${match}: svitlobot ${periods(bot[group])} | svitlo.live ${periods(live[group])}`);
  }
  return lines;
}

/** Agreeing days in a row, counted back from the last day before today that is over. */
export function agreeingStreak(byDay: Map<string, ReportRow[]>, today: string): number {
  let streak = 0;
  for (const day of [...byDay.keys()].filter((d) => d < today).sort().reverse()) {
    const rows = byDay.get(day)!;
    if (!AGREE.has(rows[rows.length - 1]!.summary)) break;
    streak++;
  }
  return streak;
}

export function formatReport(rows: readonly ReportRow[], now: Date): string {
  const byDay = new Map<string, ReportRow[]>();
  for (const row of rows) byDay.set(row.day, [...(byDay.get(row.day) ?? []), row]);
  const days = [...byDay.keys()].sort();
  const lines = [`${days.length} day(s) in the table`];
  for (const day of days) lines.push(...dayLines(byDay.get(day)!, day));
  const newest = rows.reduce((a, r) => (r.last_seen_at > a ? r.last_seen_at : a), "");
  if (newest) lines.push(`Last run: ${newest}`);
  const streak = agreeingStreak(byDay, kyivDay(now.toISOString()));
  lines.push(`Stop rule: ${streak} agreeing day(s) in a row, ${STOP_AFTER_DAYS} needed`
    + (streak >= STOP_AFTER_DAYS ? ": MET, the job can be stopped." : "."));
  return lines.join("\n");
}
