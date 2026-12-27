// Pure parser for the schedule text LOE publishes. Anything not fully understood is null (unknown).
import { SUBQUEUES } from "./subqueues.ts";
import type { Outage, Subqueue } from "./types.ts";

export type ScheduleGroups = Record<Subqueue, Outage[] | null>;

export interface ParsedSchedule {
  date: string;                    // YYYY-MM-DD, from the text
  sourceUpdatedAt: string | null;  // "YYYY-MM-DD HH:MM" Kyiv
  groups: ScheduleGroups;
}

const INTERVAL = String.raw`з \d{1,2}:\d{2} до \d{1,2}:\d{2}`;
const NO_POWER = new RegExp(
  String.raw`^Електроенергії немає ${INTERVAL}(?:(?:,|, та|, і| та| і) ${INTERVAL})*\.$`,
);
const POWER_ON = "Електроенергія є.";
const GROUP_LINE = /^Група (\d\.\d)\. (.+)$/;
// Lines that are only a heading. Anything added to them is read like any other note.
const HEADING = /^(?:Графік погодинних відключень на \d{2}\.\d{2}\.\d{4}|Інформація станом на \d{1,2}:\d{2} \d{2}\.\d{2}\.\d{4})\.?$/;
const NOTE_SUBQUEUE = /(?<![\d.])[1-6]\.[12](?!\d|\.\d)/g;
const NOTE_TIME = /\d{1,2}:\d{2}|з \d{1,2}(?:\.00)? (?:год\.? )?до \d{1,2}/i;
const ENTITIES: Record<string, string> = { nbsp: " ", "#160": " ", amp: "&", quot: '"', "#39": "'" };

function textLines(html: string): string[] {
  return html
    .replace(/\s+/g, " ")
    .replace(/<\/(?:p|div|li|h\d|tr)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(nbsp|#160|amp|quot|#39);/g, (_, name: string) => ENTITIES[name]!)
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/**
 * A page LOE has put nothing on: no text is left once the tags are gone. A picture or an embedded
 * file is something published that we cannot read, so it does not count as empty.
 */
export function isEmptySchedule(html: string): boolean {
  return textLines(html).length === 0 && !/<(?:img|iframe|object|embed|svg|video)\b/i.test(html);
}

/** "13.12.2026" to "2026-12-13", or null when there is no such day. */
export function isoDate(text: string): string | null {
  const [day, month, year] = text.split(".");
  const iso = `${year}-${month}-${day}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null;
}

/** "HH:MM", or null when it is not a time of day. */
export function clock(text: string): string | null {
  const [hours, minutes] = text.split(":").map(Number) as [number, number];
  if (minutes > 59 || hours > 24 || (hours === 24 && minutes !== 0)) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function parseBody(body: string): Outage[] | null {
  if (body === POWER_ON) return [];
  if (!NO_POWER.test(body)) return null;
  const outages: Outage[] = [];
  for (const match of body.matchAll(/з (\d{1,2}:\d{2}) до (\d{1,2}:\d{2})/g)) {
    const from = clock(match[1]!);
    let to = clock(match[2]!);
    if (to === "00:00") to = "24:00"; // an outage that lasts to the end of the day
    if (from === null || to === null || from >= to) return null;
    outages.push({ from, to });
  }
  return outages;
}

function parseGroups(lines: string[]): ScheduleGroups {
  const found = new Map<string, Outage[] | null>();
  const broken = new Set<string>();
  for (const line of lines) {
    const match = GROUP_LINE.exec(line);
    if (match) {
      const group = match[1]!;
      const outages = parseBody(match[2]!);
      if (found.has(group) && JSON.stringify(found.get(group)) !== JSON.stringify(outages)) {
        broken.add(group);
      }
      found.set(group, outages);
      continue;
    }
    if (HEADING.test(line)) continue;
    // A note may change what the group lines say. It makes the subqueues it names unknown,
    // and if it gives a time without naming any, all of them.
    const named = line.match(NOTE_SUBQUEUE);
    if (named) named.forEach((group) => broken.add(group));
    else if (NOTE_TIME.test(line)) SUBQUEUES.forEach((group) => broken.add(group));
  }
  return Object.fromEntries(
    SUBQUEUES.map((group) => [group, broken.has(group) ? null : (found.get(group) ?? null)]),
  ) as ScheduleGroups;
}

/** null when the text has no single date or not one subqueue can be read. */
export function parseSchedule(html: string): ParsedSchedule | null {
  const lines = textLines(html);
  const text = lines.join("\n");
  const dates = new Set(
    [...text.matchAll(/Графік погодинних відключень на (\d{2}\.\d{2}\.\d{4})/g)].map((m) => m[1]!),
  );
  const date = dates.size === 1 ? isoDate([...dates][0]!) : null;
  if (!date) return null;

  const groups = parseGroups(lines);
  if (Object.values(groups).every((outages) => outages === null)) return null;

  const asOf = /Інформація станом на (\d{1,2}:\d{2}) (\d{2}\.\d{2}\.\d{4})/.exec(text);
  const asOfDate = asOf ? isoDate(asOf[2]!) : null;
  const sourceUpdatedAt = asOf && asOfDate ? `${asOfDate} ${asOf[1]!.padStart(5, "0")}` : null;
  return { date, sourceUpdatedAt, groups };
}
