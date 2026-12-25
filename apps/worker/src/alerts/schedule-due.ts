// Pure: which schedule pushes one phone is due, and which baselines move without a push.
// Rules 8-11 of docs/schedule-alerts-plan.md and step 4 of docs/unpublished-hours-plan.md; the
// rules themselves live in @svitlomap/shared.
import {
  changedLines, changeExpiry, type Day, dueWarnings, isQuietHours, kyivEpoch, kyivMinutes,
  phonePeriods, SCHEDULE_ALERTS, type ScheduleMessage,
} from "@svitlomap/shared";
import type { AlertDevice } from "../db/alert-devices.ts";
import type { SentRow, SentWrite } from "../db/schedule-sent.ts";
import { firstHours, firstHoursKey, lastEnd, todayBaseline } from "./first-hours.ts";
import { mergePeriods, readPeriods, readWarned, warningKey } from "./schedule-baseline.ts";

/** The schedules pushes may use: groups null (or no tomorrow) when unknown or stale. */
export interface ScheduleDays {
  today: Day;
  tomorrow: Day | null;
  /** Today's subqueues nobody has published hours for. Not a stale or unreadable copy. */
  unpublished: ReadonlySet<string>;
}

export interface Planned {
  device: AlertDevice;
  rank: number;           // which go first under the cap: warnings, then changes, then tomorrow
  message: ScheduleMessage;
  writes: SentWrite[];    // the claims; for a warning one per message line, in the same order
  expiresAt: number;      // epoch ms: the push TTL ends here
}

export interface DevicePlan { pushes: Planned[]; silent: SentWrite[] }

const find = (rows: readonly SentRow[], kind: SentRow["kind"], key: string) =>
  rows.find((row) => row.kind === kind && row.key === key);

const MIDNIGHT = 24 * 60;

function tomorrowPlan(
  device: AlertDevice, tomorrow: Day | null, rows: readonly SentRow[], now: Date, plan: DevicePlan,
): void {
  if (!tomorrow?.groups) return;
  const quiet = isQuietHours(now);
  // From 23:00 only a first push; a change at night is not sent at 07:00 either (rule 10).
  if (quiet && (kyivMinutes(now) < SCHEDULE_ALERTS.quietFromMin
    || find(rows, "tomorrow", tomorrow.date))) return;
  const periods = phonePeriods(device.lines, tomorrow.groups);
  const base = { deviceHash: device.deviceHash, kind: "tomorrow" as const, key: tomorrow.date };
  const expiresAt = kyivEpoch(now, MIDNIGHT);
  const record = find(rows, "tomorrow", tomorrow.date);
  if (!record) {
    // Wait for LOE to fill in at least one line: «графік невідомий» alone would use the push up.
    if (periods.every((line) => line.periods === null)) return;
    plan.pushes.push({
      device, rank: 2, expiresAt,
      message: { type: "tomorrow", date: tomorrow.date, lines: periods },
      writes: [{ ...base, fingerprint: JSON.stringify(periods), sentCount: 1, expect: null }],
    });
    return;
  }
  const old = readPeriods(record.fingerprint);
  const fingerprint = JSON.stringify(mergePeriods(old, periods));
  if (fingerprint === record.fingerprint) return;
  const expect = { fingerprint: record.fingerprint, sentCount: record.sentCount };
  // A line LOE has filled in since the last push is news too: that push said «невідомий».
  const filledIn = periods.some((line) => line.periods !== null &&
    old.some((before) => before.lineId === line.lineId && before.periods === null));
  const changed = filledIn || changedLines(old, periods, 0).length > 0;
  if (changed && record.sentCount < SCHEDULE_ALERTS.tomorrowPerDate) {
    plan.pushes.push({
      device, rank: 2, expiresAt,
      message: {
        type: "tomorrow_changed", date: tomorrow.date, lines: periods, count: record.sentCount + 1,
      },
      writes: [{ ...base, fingerprint, sentCount: record.sentCount + 1, expect }],
    });
  } else if (!changed) {
    // A line added or newly known: remember it, so a later change to it counts.
    plan.silent.push({ ...base, fingerprint, sentCount: record.sentCount, expect });
  }
}

function todayPlan(
  device: AlertDevice, days: ScheduleDays, rows: readonly SentRow[], now: Date, plan: DevicePlan,
): void {
  const { today, unpublished } = days;
  const periods = phonePeriods(device.lines, today.groups);
  const base = { deviceHash: device.deviceHash, kind: "today" as const, key: today.date };
  const record = find(rows, "today", today.date);
  const old = record ? readPeriods(record.fingerprint) : [];
  // A line now unknown keeps its old periods, so a change made meanwhile still shows later.
  const next = todayBaseline(old, periods, device.lines, today, unpublished);
  const fingerprint = JSON.stringify(next);
  if (!record) {
    if (next.length) plan.silent.push({ ...base, fingerprint, sentCount: 0, expect: null });
    return;
  }
  if (fingerprint === record.fingerprint) return;
  const expect = { fingerprint: record.fingerprint, sentCount: record.sentCount };
  const quiet = isQuietHours(now);
  const at = kyivMinutes(now);
  const changed = quiet || record.sentCount >= SCHEDULE_ALERTS.todayChangedPerDay
    ? [] : changedLines(old, periods, at);
  const first = quiet || find(rows, "today", firstHoursKey(today.date))
    ? [] : firstHours(old, periods, at);
  const firstSent: SentWrite[] = first.length ? [{
    ...base, key: firstHoursKey(today.date), fingerprint: JSON.stringify(first), sentCount: 1,
    expect: null,
  }] : [];
  if (changed.length) {
    // Another line's first hours in the same run share this push.
    const lines = [...changed, ...first];
    plan.pushes.push({
      device, rank: 1, expiresAt: changeExpiry(old, lines, now),
      message: { type: "today_changed", date: today.date, lines, count: record.sentCount + 1 },
      writes: [{ ...base, fingerprint, sentCount: record.sentCount + 1, expect }, ...firstSent],
    });
  } else if (first.length) {
    // «tomorrow» dated today: every app copy words it «Графік на сьогодні».
    plan.pushes.push({
      device, rank: 1, expiresAt: kyivEpoch(now, lastEnd(first)),
      message: { type: "tomorrow", date: today.date, lines: first, count: 1 },
      writes: [{ ...base, fingerprint, sentCount: record.sentCount, expect }, ...firstSent],
    });
  } else {
    // Also in quiet hours and past the caps: the news is dropped, not sent later.
    plan.silent.push({ ...base, fingerprint, sentCount: record.sentCount, expect });
  }
}

function warningPlan(
  device: AlertDevice, days: ScheduleDays, rows: readonly SentRow[], now: Date, plan: DevicePlan,
): void {
  const mine = rows.filter((row) => row.kind === "warning");
  // Lines with unknown periods give no outages here, so nothing is claimed about them.
  for (const due of dueWarnings(device.lines, days.today, days.tomorrow, readWarned(mine), now)) {
    plan.pushes.push({
      device, rank: 0, expiresAt: due.start,
      message: {
        type: "warning", date: due.date, at: due.at,
        lines: due.lines.map(({ lineId, until, nextDay }) => ({ lineId, until, nextDay })),
      },
      writes: due.lines.map((line) => ({
        deviceHash: device.deviceHash, kind: "warning", key: warningKey(due.date, line.lineId, due.at),
        fingerprint: JSON.stringify({ from: due.start, to: line.end }), sentCount: 1, expect: null,
      })),
    });
  }
}

/**
 * Just after midnight: the first "tomorrow" push for the day that is now today, when LOE published
 * it too late for 23:00 (rule 10). Same record as the evening push, so it goes out once.
 */
function lateTomorrowPlan(
  device: AlertDevice, today: Day, rows: readonly SentRow[], now: Date, plan: DevicePlan,
): void {
  if (!today.groups || kyivMinutes(now) >= SCHEDULE_ALERTS.firstTomorrowUntilMin) return;
  if (find(rows, "tomorrow", today.date)) return;
  const periods = phonePeriods(device.lines, today.groups);
  if (periods.every((line) => line.periods === null)) return;
  plan.pushes.push({
    device, rank: 2, expiresAt: kyivEpoch(now, MIDNIGHT),
    message: { type: "tomorrow", date: today.date, lines: periods },
    writes: [{
      deviceHash: device.deviceHash, kind: "tomorrow", key: today.date,
      fingerprint: JSON.stringify(periods), sentCount: 1, expect: null,
    }],
  });
}

/** `rows`: this device's records. */
export function planDevice(
  device: AlertDevice, days: ScheduleDays, rows: readonly SentRow[], now: Date,
): DevicePlan {
  const plan: DevicePlan = { pushes: [], silent: [] };
  warningPlan(device, days, rows, now, plan);
  todayPlan(device, days, rows, now, plan);
  tomorrowPlan(device, days.tomorrow, rows, now, plan);
  lateTomorrowPlan(device, days.today, rows, now, plan);
  return plan;
}

/** The message with only the claimed parts: a warning keeps the lines whose claim won. */
export function claimedMessage(planned: Planned, won: readonly boolean[]): ScheduleMessage | null {
  const { message } = planned;
  if (message.type !== "warning") return won[0] ? message : null;
  const lines = message.lines.filter((_, index) => won[index]);
  return lines.length ? { ...message, lines } : null;
}
