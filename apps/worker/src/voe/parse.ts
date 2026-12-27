// Pure: one of VOE's outage tables (voe.com.ua/disconnection/...) into rows. Columns are found by
// their headings, since the planned table has one more than the emergency one.
import type { NoticeKind } from "@svitlomap/shared";

export interface VoeRow {
  id: string;
  kind: NoticeKind;
  from: string;
  until: string | null;
  confirmed: boolean;
  /** «ВІННИЦЯ: вулиця Х 1,2; вулиця У 3», several settlements separated by commas. */
  addresses: string;
}

const EMPTY = "За вибраний період інформації немає";

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", nbsp: " ", lt: "<", gt: ">" };

const cellText = (html: string) => html
  .replace(/<[^>]+>/g, " ")
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all)
  .replace(/\s+/g, " ")
  .trim();

function kindOf(type: string): NoticeKind | null {
  if (/обмеж|ГАВ/i.test(type)) return "limits";
  if (/аварійн/i.test(type)) return "emergency";
  return /планов/i.test(type) ? "planned" : null;
}

const stampOf = (text: string) => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.exec(text)?.[0] ?? null;

/** Rows still open. Throws when the page is not the table we know, so an old copy is kept. */
export function parseVoePage(html: string): VoeRow[] {
  const table = /<table[\s\S]*?<\/table>/.exec(html)?.[0];
  if (!table) {
    if (html.includes(EMPTY)) return [];
    throw new Error("no outage table");
  }
  const [head, ...body] = (table.match(/<tr[\s\S]*?<\/tr>/g) ?? [])
    .map((row) => (row.match(/<t[dh][\s\S]*?<\/t[dh]>/g) ?? []).map(cellText));
  const column = (start: string) => {
    const index = head?.findIndex((name) => name.startsWith(start)) ?? -1;
    if (index < 0) throw new Error(`no column «${start}»`);
    return index;
  };
  const type = column("Тип"), until = column("Плановий час"), addresses = column("Назва вулиць");
  const from = column("Початок"), ended = column("Фактичний"), id = column("ID");
  const status = head!.indexOf("Статус");
  const rows: VoeRow[] = [];
  for (const cells of body) {
    const kind = kindOf(cells[type] ?? "");
    const start = stampOf(cells[from] ?? "");
    if (!kind || !start || !cells[id] || cells[ended]) continue;
    rows.push({
      id: cells[id]!, kind, from: start, until: stampOf(cells[until] ?? ""),
      confirmed: status < 0 || !/^не /i.test(cells[status] ?? ""),
      addresses: cells[addresses] ?? "",
    });
  }
  if (body.length && !rows.length && !body.some((cells) => cells.length === head!.length || cells[0]?.startsWith(EMPTY))) {
    throw new Error("unreadable outage rows");
  }
  return rows;
}

/** The page numbers of a long table: 0 is the page itself. */
export function lastPage(html: string): number {
  return Math.max(0, ...[...html.matchAll(/[?&](?:amp;)?page=(\d+)/g)].map((found) => Number(found[1])));
}
