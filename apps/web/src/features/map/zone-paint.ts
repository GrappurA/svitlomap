// Pure paint and filter expressions for the block zones. The source never changes; only these do.
//
// zones.geojson holds two kinds of features:
//   blocks:  polygons with z, the block's subqueue;
//   borders: lines with a (subqueue on the right of the line direction) and b (on the left);
//            a missing side is uncoloured.
// A border is drawn as up to two strips, each in its side's colour and offset into that side,
// and only where the two sides differ, so neighbours of the same colour merge into one area.
import type { ExpressionSpecification } from "maplibre-gl";
import { type Status, SUBQUEUES } from "@svitlomap/shared";
import { STATUS_COLORS } from "../../app/status-style.ts";
import type { SubqueueStatuses } from "./building-paint.ts";
import { TRANSPARENT } from "./building-paint.ts";

export type Side = "a" | "b";
const ORDER: Status[] = ["green", "yellow", "red", "grey"];
/** Status of a missing or unknown side. */
export const NONE = "none";

export const BORDER_WIDTH = 2.5;
/** Positive line-offset is the right of the line, where side a lies. */
export const BORDER_OFFSET: Record<Side, number> = { a: BORDER_WIDTH / 2, b: -BORDER_WIDTH / 2 };

/** The property as a string; "" when missing (to-string of null). */
function subqueueOf(key: string): ExpressionSpecification {
  return ["to-string", ["get", key]];
}

/** match over the subqueues, grouped by status: one output per status, else `fallback`. */
function bySubqueue(
  key: string, statuses: SubqueueStatuses, output: (status: Status) => string, fallback: string,
): ExpressionSpecification {
  const branches: unknown[] = [];
  for (const status of ORDER) {
    const labels = SUBQUEUES.filter((s) => statuses[s] === status);
    if (labels.length) branches.push(labels, output(status));
  }
  return ["match", subqueueOf(key), ...branches, fallback] as ExpressionSpecification;
}

/** "green" | "yellow" | "red" | "grey" for a subqueue property, NONE when missing or unknown. */
export function statusOf(key: string, statuses: SubqueueStatuses): ExpressionSpecification {
  return bySubqueue(key, statuses, (status) => status, NONE);
}

/** fill-color of a block: its subqueue's status colour; transparent without one. */
export function zoneFillColor(statuses: SubqueueStatuses): ExpressionSpecification {
  return bySubqueue("z", statuses, (status) => STATUS_COLORS[status], TRANSPARENT);
}

/** line-color of one side of a border. */
export function borderColor(side: Side, statuses: SubqueueStatuses): ExpressionSpecification {
  return bySubqueue(side, statuses, (status) => STATUS_COLORS[status], TRANSPARENT);
}

/** Blocks only: borders have no z. */
export const ZONE_FILL_FILTER: ExpressionSpecification = ["has", "z"];

/** Lines whose `side` is coloured and differs in status from the other side. */
export function borderFilter(side: Side, statuses: SubqueueStatuses): ExpressionSpecification {
  const mine = statusOf(side, statuses);
  const other = statusOf(side === "a" ? "b" : "a", statuses);
  return ["all", ["!", ["has", "z"]], ["!=", mine, NONE], ["!=", mine, other]];
}
