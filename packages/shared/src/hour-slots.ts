// Outage lists to and from half-hour masks of one Kyiv day (48 slots). Pure.
// Both Вінниця sources work in half or whole hours, so the masks are exact for them; a time off the
// half hour marks its whole slot as off.
import type { Outage } from "./types.ts";

export const DAY_SLOTS = 48;
const SLOT_MINUTES = 30;

const minuteOf = (clock: string) => {
  const [hours, minutes] = clock.split(":").map(Number) as [number, number];
  return hours * 60 + minutes;
};

const clockOf = (slot: number) => {
  const minute = slot * SLOT_MINUTES;
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
};

/** true for each half hour without power. */
export function outageMask(outages: readonly Outage[]): boolean[] {
  const mask = new Array<boolean>(DAY_SLOTS).fill(false);
  for (const { from, to } of outages) {
    const end = Math.min(Math.ceil(minuteOf(to) / SLOT_MINUTES), DAY_SLOTS);
    for (let s = Math.floor(minuteOf(from) / SLOT_MINUTES); s < end; s++) mask[s] = true;
  }
  return mask;
}

/** Back to outages, joined where they touch; the last one ends "24:00". */
export function maskOutages(mask: readonly boolean[]): Outage[] {
  const outages: Outage[] = [];
  let start = -1;
  for (let s = 0; s <= DAY_SLOTS; s++) {
    const off = s < DAY_SLOTS && mask[s];
    if (off && start < 0) start = s;
    if (!off && start >= 0) {
      outages.push({ from: clockOf(start), to: clockOf(s) });
      start = -1;
    }
  }
  return outages;
}
