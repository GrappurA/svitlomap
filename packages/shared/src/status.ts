// Pure status of a building or place at a moment. Unknown is grey, never "power on".
import { KYIV_ZONE } from "./kyiv.ts";
import type { ScheduleGroups } from "./schedule-parse.ts";
import type { Outage, Subqueue } from "./types.ts";

export type Status = "green" | "yellow" | "red" | "grey";

/** An outage starting this soon turns green into yellow. */
export const YELLOW_MINUTES = 30;

export interface PowerState {
  status: Status;
  /** Red: when power should return. Green and yellow: when the next outage starts. Kyiv "HH:MM". */
  until: string | null;
}

const UNKNOWN: PowerState = { status: "grey", until: null };

const KYIV_TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: KYIV_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function minutes(time: string): number {
  const [hours, mins] = time.split(":").map(Number) as [number, number];
  return hours * 60 + mins;
}

let lastMinute = { minute: NaN, value: 0 };

/** The last answer is kept: one map update asks thousands of times, and formatting is slow. */
export function kyivMinutes(now: Date): number {
  const minute = Math.floor(now.getTime() / 60_000);
  if (minute !== lastMinute.minute) lastMinute = { minute, value: minutes(KYIV_TIME.format(now)) };
  return lastMinute.value;
}

/** State by today's outages only; tomorrow is not considered. */
export function outageState(outages: Outage[] | null, now: Date): PowerState {
  if (outages === null) return UNKNOWN;
  const at = kyivMinutes(now);
  const sorted = [...outages].sort((a, b) => minutes(a.from) - minutes(b.from));
  // Join intervals that touch or overlap, so the return time is the real one.
  let end: string | null = null;
  for (const { from, to } of sorted) {
    const active = end === null
      ? minutes(from) <= at && at < minutes(to)
      : minutes(from) <= minutes(end) && minutes(to) > minutes(end);
    if (active) end = to;
  }
  if (end !== null) return { status: "red", until: end };
  const next = sorted.find((o) => minutes(o.from) > at);
  if (!next) return { status: "green", until: null };
  return { status: minutes(next.from) - at <= YELLOW_MINUTES ? "yellow" : "green", until: next.from };
}

const SEVERITY: Record<Status, number> = { green: 0, yellow: 1, red: 2, grey: 3 };

/** One state per subqueue of a building or place. */
export function subqueueStates(
  subqueues: readonly Subqueue[], groups: ScheduleGroups | null, now: Date,
): PowerState[] {
  return subqueues.map((subqueue) => outageState(groups?.[subqueue] ?? null, now));
}

/** A place takes the worst of its subqueues, and grey if any is unknown or there is none. */
export function placeState(
  subqueues: readonly Subqueue[],
  generator: boolean,
  groups: ScheduleGroups | null,
  now: Date,
): PowerState {
  if (generator) return { status: "green", until: null };
  return worstState(subqueueStates(subqueues, groups, now));
}

/** The worst of several states; grey when there is none. */
export function worstState(states: readonly PowerState[]): PowerState {
  if (!states.length) return UNKNOWN;
  return states.reduce((worst, state) => {
    const diff = SEVERITY[state.status] - SEVERITY[worst.status];
    if (diff !== 0) return diff > 0 ? state : worst;
    if (!state.until || !worst.until) return state.until ? state : worst;
    // Same colour: power returns at the later time, or goes off at the earlier one.
    const later = minutes(state.until) > minutes(worst.until);
    return later === (state.status === "red") ? state : worst;
  });
}
