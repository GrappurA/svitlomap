// Pure rules for pushes from LOE's schedule: tomorrow, a warning before an outage, today changed.
// Rules: docs/schedule-alerts-plan.md. Times are Kyiv minutes unless named as epoch ms.
import type { LinePeriods } from "./alert-types.ts";
import type { ScheduleGroups } from "./schedule-parse.ts";
import {
  DAY_MINUTES, fromMinutes, linePeriods, periodsAfter, samePeriods, toMinutes,
} from "./schedule-periods.ts";
import { KYIV_ZONE } from "./kyiv.ts";
import { kyivDate } from "./schedule-rules.ts";
import { kyivMinutes } from "./status.ts";
import type { Subqueue } from "./types.ts";

export const SCHEDULE_ALERTS = {
  warnAheadMin: 30,        // a warning goes out at most this long before an outage starts
  quietFromMin: 23 * 60,   // tomorrow and change pushes are not sent from 23:00
  quietUntilMin: 7 * 60,   // until 07:00; what falls in between is dropped
  firstTomorrowUntilMin: 30,  // but the first tomorrow push may still go out until 00:30
  tomorrowPerDate: 2,      // the first tomorrow push and one change
  todayChangedPerDay: 3,
  pushesPerRun: 30,        // free plan: 50 outgoing requests per run, 2 go to LOE; 500 on the paid one
  keepMs: 2 * 24 * 60 * 60 * 1000,  // sent records are kept this long
} as const;

export interface LineSubqueues { lineId: string; subqueues: readonly Subqueue[] }

export function isQuietHours(now: Date): boolean {
  const at = kyivMinutes(now);
  return at >= SCHEDULE_ALERTS.quietFromMin || at < SCHEDULE_ALERTS.quietUntilMin;
}

const KYIV_WALL = new Intl.DateTimeFormat("en-US", {
  timeZone: KYIV_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

const HOUR_MS = 60 * 60_000;
const MAX_OFFSETS = 500;
const offsets = new Map<number, number>();

/**
 * Kyiv's offset from UTC at an instant, in ms (2 or 3 hours). Clocks change only on a whole UTC
 * hour, so one answer holds for the hour. Kept, because formatting a date is slow and planning
 * pushes asks for every outage of every line.
 */
function kyivOffsetMs(epoch: number): number {
  const hour = Math.floor(epoch / HOUR_MS);
  let offset = offsets.get(hour);
  if (offset === undefined) {
    offset = formattedOffsetMs(hour * HOUR_MS);
    if (offsets.size >= MAX_OFFSETS) offsets.clear();
    offsets.set(hour, offset);
  }
  return offset;
}

function formattedOffsetMs(epoch: number): number {
  const parts = Object.fromEntries(KYIV_WALL.formatToParts(new Date(epoch)).map((p) => [p.type, p.value]));
  const wall = Date.UTC(+parts.year!, +parts.month! - 1, +parts.day!, +parts.hour!, +parts.minute!);
  return wall - (epoch - (epoch % 60_000));
}

let lastMidnight = { minute: NaN, wall: 0 };

/** Today's Kyiv midnight as if it were UTC. The last answer is kept, like kyivMinutes. */
function midnightWall(now: Date): number {
  const minute = Math.floor(now.getTime() / 60_000);
  if (minute !== lastMidnight.minute) {
    lastMidnight = { minute, wall: Date.parse(`${kyivDate(now)}T00:00:00Z`) };
  }
  return lastMidnight.wall;
}

/**
 * Epoch ms of a Kyiv wall-clock minute counted from today's midnight; 1440 and up are tomorrow.
 * Uses the offset in force at that minute, so daylight-saving nights come out right.
 */
export function kyivEpoch(now: Date, minute: number): number {
  const wall = midnightWall(now) + minute * 60_000;
  return wall - kyivOffsetMs(wall - kyivOffsetMs(wall));
}

/** Each line's periods for a day, in the order given. */
export function phonePeriods(
  lines: readonly LineSubqueues[], groups: ScheduleGroups | null | undefined,
): LinePeriods[] {
  return lines.map((line) => ({ lineId: line.lineId, periods: linePeriods(groups, line.subqueues) }));
}

/**
 * Lines whose periods from `fromMinute` on differ. A line missing on either side, or unknown on
 * either side, is not a change (a new saved line must not look like a new outage).
 */
export function changedLines(
  before: readonly LinePeriods[], after: readonly LinePeriods[], fromMinute: number,
): LinePeriods[] {
  return after.flatMap((line) => {
    const old = before.find((b) => b.lineId === line.lineId)?.periods;
    if (!old || !line.periods) return [];
    const next = periodsAfter(line.periods, fromMinute);
    return samePeriods(periodsAfter(old, fromMinute), next) ? [] : [{ lineId: line.lineId, periods: next }];
  });
}

/**
 * Epoch ms when a today-changed push stops being useful: the end of the first changed period,
 * old or new, after now. Never less than a minute from now.
 */
export function changeExpiry(
  before: readonly LinePeriods[], changed: readonly LinePeriods[], now: Date,
): number {
  const at = kyivMinutes(now);
  const ends = changed.flatMap((line) => {
    const old = before.find((b) => b.lineId === line.lineId)?.periods ?? [];
    return [...periodsAfter(old, at), ...(line.periods ?? [])].map((p) => toMinutes(p.to));
  });
  const end = ends.length ? Math.min(...ends) : DAY_MINUTES;
  return Math.max(kyivEpoch(now, end), now.getTime() + 60_000);
}

/** A warning already sent: the outage it was about, in epoch ms. */
export interface Warned { lineId: string; from: number; to: number }

export interface DueWarning {
  start: number;           // epoch ms the outage starts
  date: string;            // YYYY-MM-DD of the start
  at: string;              // "HH:MM" of the start
  lines: { lineId: string; until: string; nextDay: boolean; end: number }[];
}

export interface Day { date: string; groups: ScheduleGroups | null }

/** A line's outages today and tomorrow on one timeline (tomorrow + 1440), joined over midnight. */
function timeline(line: LineSubqueues, today: Day, tomorrow: Day | null): [number, number][] {
  const spans: [number, number][] = [];
  const add = (groups: ScheduleGroups | null, shift: number) => {
    for (const p of linePeriods(groups, line.subqueues) ?? []) {
      const span: [number, number] = [toMinutes(p.from) + shift, toMinutes(p.to) + shift];
      const previous = spans.at(-1);
      if (previous && span[0] <= previous[1]) previous[1] = Math.max(previous[1], span[1]);
      else spans.push(span);
    }
  };
  add(today.groups, 0);
  if (tomorrow) add(tomorrow.groups, DAY_MINUTES);
  return spans;
}

/**
 * Outages starting within the next `warnAheadMin` minutes, grouped by start time. An outage that
 * overlaps one already warned for the line is the same outage moved: the change push covers it.
 */
export function dueWarnings(
  lines: readonly LineSubqueues[], today: Day, tomorrow: Day | null,
  warned: readonly Warned[], now: Date,
): DueWarning[] {
  const ahead = SCHEDULE_ALERTS.warnAheadMin * 60_000;
  const byStart = new Map<number, DueWarning>();
  for (const line of lines) {
    for (const [from, to] of timeline(line, today, tomorrow)) {
      // Real time, not wall-clock minutes, so a daylight-saving night does not skip a warning.
      const start = kyivEpoch(now, from);
      if (start <= now.getTime() || start - now.getTime() > ahead) continue;
      const end = kyivEpoch(now, to);
      if (warned.some((w) => w.lineId === line.lineId && w.from < end && start < w.to)) continue;
      const nextDayStart = from >= DAY_MINUTES;
      const due = byStart.get(start) ?? {
        start,
        date: nextDayStart && tomorrow ? tomorrow.date : today.date,
        at: fromMinutes(from % DAY_MINUTES),
        lines: [],
      };
      due.lines.push({
        lineId: line.lineId,
        until: fromMinutes(to > DAY_MINUTES ? (to - 1) % DAY_MINUTES + 1 : to),
        nextDay: !nextDayStart && to > DAY_MINUTES,
        end,
      });
      byStart.set(start, due);
    }
  }
  return [...byStart.values()].sort((a, b) => a.start - b.start);
}
