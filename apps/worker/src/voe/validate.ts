// Pure: rows sent by the fetcher (scripts/outages/). Anything unexpected refuses the whole list:
// a part of it would read as «no outage» for the rest.
import type { NoticeKind } from "@svitlomap/shared";
import type { VoeRow } from "./parse.ts";

export const MAX_ROWS = 500;
export const MAX_BODY_BYTES = 1_000_000;

const KINDS: readonly NoticeKind[] = ["emergency", "limits", "planned"];
const isStamp = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value);

/** What every company's row has; null when any of it is not as it must be. */
export function readCommon(value: unknown): Omit<VoeRow, "addresses"> | null {
  const { id, kind, from, until, confirmed } = (value ?? {}) as Record<string, unknown>;
  if (typeof id !== "string" || !/^\d{1,12}$/.test(id) || !KINDS.includes(kind as NoticeKind)) return null;
  if (!isStamp(from) || (until !== null && !isStamp(until))) return null;
  if (typeof confirmed !== "boolean") return null;
  return { id, kind: kind as NoticeKind, from, until, confirmed };
}

function readVoeRow(value: unknown): VoeRow | null {
  const common = readCommon(value);
  const addresses = (value as { addresses?: unknown } | null)?.addresses;
  return common && typeof addresses === "string" ? { ...common, addresses } : null;
}

/** Every row of a list read, or null. */
export function readRows<Row>(rows: unknown, readRow: (row: unknown) => Row | null): Row[] | null {
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) return null;
  const read = rows.map(readRow);
  return read.every((row) => row !== null) ? read as Row[] : null;
}

export const parseRows = (value: unknown): VoeRow[] | null =>
  readRows((value as { rows?: unknown } | null)?.rows, readVoeRow);
