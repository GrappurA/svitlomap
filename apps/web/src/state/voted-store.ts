// When this phone last voted on a spot, so the buttons can stay hidden while the server
// would refuse another report. Kept on the phone only.
import { REPORT_LIMITS } from "@svitlomap/shared";

const KEY = "svitlomap.voted";

export type Votes = Record<string, number>;

/** Only votes still hiding their buttons; damaged data counts as no vote. */
export function liveVotes(data: unknown, now: number): Votes {
  if (typeof data !== "object" || data === null) return {};
  return Object.fromEntries(Object.entries(data).filter((entry): entry is [string, number] => {
    const at = entry[1];
    return typeof at === "number" && at <= now && now - at < REPORT_LIMITS.spotCooldownMs;
  }));
}

let held: Votes = {}; // also works when storage is blocked

function read(now: number): Votes {
  try {
    held = { ...liveVotes(JSON.parse(localStorage.getItem(KEY) ?? "{}"), now), ...held };
  } catch {
    // keep what is in memory
  }
  return liveVotes(held, now);
}

export function hasVoted(spot: string, now = Date.now()): boolean {
  return spot in read(now);
}

export function markVoted(spot: string, now = Date.now()): void {
  held = { ...read(now), [spot]: now };
  try {
    localStorage.setItem(KEY, JSON.stringify(held));
  } catch {
    // kept in memory until the app closes
  }
}
