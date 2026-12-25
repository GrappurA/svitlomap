// Pure rules for saved lines. Stored text may be damaged, so nothing in it is trusted.
import { type Subqueue, SUBQUEUES } from "@svitlomap/shared";
import type { LineDraft } from "../../app/contracts.ts";
import { queueWords } from "../../city-data/queue-words.ts";

export interface SavedLine {
  id: string;
  name: string;
  label: string;          // address or "Підчерга 3.1"
  subqueues: Subqueue[];
  /** The address's building, for return alerts. Missing or null: alerts are unavailable. */
  point?: { lat: number; lon: number } | null;
  /** The point was picked by hand on the map, so it can be changed. */
  marked?: true;
  /** The city the address is in. Missing: Lviv (lines saved before several cities). */
  city?: string;
}

export const MAX_NAME = 40;

function isSubqueue(value: unknown): value is Subqueue {
  return SUBQUEUES.includes(value as Subqueue);
}

/** A damaged point only costs the alerts, never the line. */
function readPoint(value: unknown): { lat: number; lon: number } | null {
  const { lat, lon } = (value ?? {}) as Record<string, unknown>;
  return typeof lat === "number" && typeof lon === "number" &&
    Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

/** A line with any unreadable subqueue is dropped: keeping the rest could show power wrongly. */
function readLine(value: unknown): SavedLine | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, name, label, subqueues, point: held, marked, city } = value as Record<string, unknown>;
  if (typeof id !== "string" || !id || typeof name !== "string" || !name.trim()) return null;
  if (!Array.isArray(subqueues) || !subqueues.length || !subqueues.every(isSubqueue)) return null;
  const point = readPoint(held);
  return {
    ...(point ? { point } : {}),
    ...(point && marked === true ? { marked } : {}),
    ...(typeof city === "string" && city ? { city } : {}),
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

/** «вул. Х, 5 · підчерга 3.1»; a підчерга chosen without an address is not said twice. */
export function draftSummary({ label, subqueues, asked }: LineDraft): string {
  const words = queueWords();
  return asked ? `${label} · ${words.one} ${subqueues.map(words.label).join(", ")}` : label;
}

export function removeLine(lines: SavedLine[], id: string): SavedLine[] {
  return lines.filter((line) => line.id !== id);
}

/** The line with the house its owner marked on the map. */
export function markLine(
  lines: SavedLine[], id: string, { lat, lon }: { lat: number; lon: number },
): SavedLine[] {
  return lines.map((line) => (line.id === id ? { ...line, point: { lat, lon }, marked: true } : line));
}

/** Where «Мої місця» takes the map: the line of that name, else the first with an address point. */
export function homePoint(lines: readonly SavedLine[]): { lat: number; lon: number } | null {
  const placed = lines.filter((line) => line.point);
  const home = placed.find((line) => line.name.trim().toLocaleLowerCase("uk") === "дім");
  return (home ?? placed[0])?.point ?? null;
}
