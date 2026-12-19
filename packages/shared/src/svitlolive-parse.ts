// Pure reader of the svitlo.live oblast page (docs/data-sources.md): per subqueue a "today" and a
// "tomorrow" table.graph, a header row starting with the date (DD.MM.YYYY), then a row "Черга N.N"
// with 24 hour cells, td.on / td.off / td.noinfo. Whole hours only.
// A subqueue with any cell not on/off is null (unknown); a day with no known subqueue is left out.
import { maskOutages } from "./hour-slots.ts";
import type { ScheduleGroups } from "./schedule-parse.ts";
import { SUBQUEUES } from "./subqueues.ts";
import type { Outage, Subqueue } from "./types.ts";

const TABLE = /<table class="graph">([\s\S]*?)<\/table>/g;
const DATE = /<td>(\d{2})\.(\d{2})\.(\d{4})<\/td>/;
const ROW = /<td>Черга (\d\.\d)<\/td>((?:\s*<td class="[a-z]+">[^<]*<\/td>)+)/;
const CELL = /<td class="([a-z]+)">/g;

function hoursOutages(cells: string[]): Outage[] | null {
  if (cells.length !== 24 || cells.some((c) => c !== "on" && c !== "off")) return null;
  return maskOutages(cells.flatMap((cell) => [cell === "off", cell === "off"]));
}

/** Days found on the page (YYYY-MM-DD), each with all 12 subqueues (null where unknown). */
export function parseSvitloLive(html: string): Map<string, ScheduleGroups> {
  const days = new Map<string, ScheduleGroups>();
  for (const [, table] of html.matchAll(TABLE)) {
    const date = DATE.exec(table!);
    const row = ROW.exec(table!);
    if (!date || !row || !SUBQUEUES.includes(row[1] as Subqueue)) continue;
    const outages = hoursOutages([...row[2]!.matchAll(CELL)].map((m) => m[1]!));
    if (outages === null) continue;
    const day = `${date[3]}-${date[2]}-${date[1]}`;
    if (!days.has(day)) {
      days.set(day, Object.fromEntries(SUBQUEUES.map((g) => [g, null])) as ScheduleGroups);
    }
    days.get(day)![row[1] as Subqueue] = outages;
  }
  return days;
}
