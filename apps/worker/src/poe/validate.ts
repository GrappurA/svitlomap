// Pure: Полтава's rows as the fetcher sends them. Anything unexpected refuses the whole list.
import type { RowStreet } from "../outages/place-rows.ts";
import { readCommon, readRows } from "../voe/validate.ts";
import type { PoeRow } from "./parse.ts";

const MAX_STREETS = 500;
const MAX_HOUSES = 1_000;
const MAX_NAME = 120;

const isName = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= MAX_NAME;

function readStreet(value: unknown): RowStreet | null {
  const { settlement, street, houses } = (value ?? {}) as Record<string, unknown>;
  if (!isName(settlement) || !isName(street)) return null;
  if (!Array.isArray(houses) || houses.length > MAX_HOUSES || !houses.every(isName)) return null;
  return { settlement, street, houses };
}

function readPoeRow(value: unknown): PoeRow | null {
  const common = readCommon(value);
  const list = (value as { streets?: unknown } | null)?.streets;
  if (!common || !Array.isArray(list) || list.length > MAX_STREETS) return null;
  const streets = list.map(readStreet);
  return streets.every((one) => one !== null) ? { ...common, streets: streets as RowStreet[] } : null;
}

/** `streetRows`, not `rows`: why is in scripts/outages/run-once.ts. */
export const parsePoeRows = (value: unknown): PoeRow[] | null =>
  readRows((value as { streetRows?: unknown } | null)?.streetRows, readPoeRow);
