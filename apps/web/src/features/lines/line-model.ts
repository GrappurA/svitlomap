// Pure rules for saved lines. Stored text may be damaged, so nothing in it is trusted.
import {
  kyivMinutes, type Outage, type ScheduleGroups, type Subqueue, SUBQUEUES,
} from "@svitlomap/shared";

export interface SavedLine {
  id: string;
  name: string;
  label: string;          // address or "Підчерга 3.1"
  subqueues: Subqueue[];
}

export const MAX_NAME = 40;

function isSubqueue(value: unknown): value is Subqueue {
  return SUBQUEUES.includes(value as Subqueue);
}

/** A line with any unreadable subqueue is dropped: keeping the rest could show power wrongly. */
function readLine(value: unknown): SavedLine | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, name, label, subqueues } = value as Record<string, unknown>;
  if (typeof id !== "string" || !id || typeof name !== "string" || !name.trim()) return null;
  if (!Array.isArray(subqueues) || !subqueues.length || !subqueues.every(isSubqueue)) return null;
  return {
    id,
    name: name.slice(0, MAX_NAME),
    label: typeof label === "string" ? label : "",
    subqueues: [...new Set(subqueues)],
  };
}

export function parseLines(text: string | null): SavedLine[] {
  let data: unknown;
  try {
    data = JSON.parse(text ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const lines = new Map<string, SavedLine>();
  for (const line of data.map(readLine)) if (line) lines.set(line.id, line);
  return [...lines.values()];
}

/** Unchanged if the name is empty or there is no subqueue. */
export function addLine(
  lines: SavedLine[], line: Omit<SavedLine, "id">, id: string,
): SavedLine[] {
  const name = line.name.trim().slice(0, MAX_NAME);
  if (!name || !line.subqueues.length) return lines;
  return [...lines, { ...line, id, name }];
}

export function removeLine(lines: SavedLine[], id: string): SavedLine[] {
  return lines.filter((line) => line.id !== id);
}

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** The next time any of the subqueues starts to be off, after any outage now going on.
 *  "unknown" if any subqueue has no schedule; null if there is no further outage today. */
export function nextOutage(
  subqueues: readonly Subqueue[], groups: ScheduleGroups | null, now: Date,
): Outage | null | "unknown" {
  if (!subqueues.length) return "unknown";
  const all: Outage[] = [];
  for (const subqueue of subqueues) {
    const outages = groups?.[subqueue];
    if (!outages) return "unknown";
    all.push(...outages);
  }
  const merged: Outage[] = [];
  for (const { from, to } of all.sort((a, b) => toMinutes(a.from) - toMinutes(b.from))) {
    const last = merged.at(-1);
    if (last && toMinutes(from) <= toMinutes(last.to)) {
      if (toMinutes(to) > toMinutes(last.to)) last.to = to;
    } else merged.push({ from, to });
  }
  const at = kyivMinutes(now);
  return merged.find((outage) => toMinutes(outage.from) > at) ?? null;
}

export function outagesText(outages: Outage[] | null): string {
  if (outages === null) return "графік невідомий";
  if (!outages.length) return "без відключень";
  return outages.map(({ from, to }) => `${from}–${to}`).sort().join(", ");
}
