// Pure paint expressions for the buildings layer. The source never changes; only these do.
//
// Each building has q: a list of subqueues (or none). For the current statuses we compute a
// 4-bit mask of the statuses its subqueues have: green 1, yellow 2, red 4, grey 8.
// One bit set: a solid colour. Several bits: a striped pattern "stripes-<mask>". No subqueue: grey.
// The expression is baked from the 12 subqueue statuses, so it stays small whatever q holds.
import type { ExpressionSpecification } from "maplibre-gl";
import {
  type ScheduleGroups, type Status, type Subqueue, SUBQUEUES, outageState,
} from "@svitlomap/shared";
import { STATUS_COLORS } from "../../app/status-style.ts";

export type SubqueueStatuses = Record<Subqueue, Status>;

export const STATUS_BITS: Record<Status, number> = { green: 1, yellow: 2, red: 4, grey: 8 };
const ORDER: Status[] = ["green", "yellow", "red", "grey"];
export const TRANSPARENT = "rgba(0,0,0,0)";

/** Status of every subqueue right now; grey when there is no schedule. */
export function subqueueStatuses(groups: ScheduleGroups | null, now: Date): SubqueueStatuses {
  const result = {} as SubqueueStatuses;
  for (const subqueue of SUBQUEUES) {
    result[subqueue] = outageState(groups?.[subqueue] ?? null, now).status;
  }
  return result;
}

/** Statuses a mask stands for, in a fixed order. */
export function maskStatuses(mask: number): Status[] {
  return ORDER.filter((status) => (mask & STATUS_BITS[status]) !== 0);
}

/** A mask is striped when its subqueues disagree. */
export function isStriped(mask: number): boolean {
  return maskStatuses(mask).length > 1;
}

/** Same rule as the expression, in plain JS: used by tests and anything off the map. */
export function buildingMask(q: readonly string[] | undefined, statuses: SubqueueStatuses): number {
  let mask = 0;
  for (const subqueue of q ?? []) {
    const status = statuses[subqueue as Subqueue];
    mask |= STATUS_BITS[status ?? "grey"];
  }
  return mask;
}

/**
 * Mask of one building. q may reach the expression as an array or as its JSON string
 * (MapLibre may serialise nested properties), so it is turned into a string and searched for
 * the quoted subqueue: '"1.1"' never matches inside '"1.2"'.
 */
export function maskExpression(statuses: SubqueueStatuses): ExpressionSpecification {
  const terms: ExpressionSpecification[] = [];
  for (const status of ORDER) {
    const subqueues = SUBQUEUES.filter((s) => statuses[s] === status);
    if (!subqueues.length) continue;
    const found = subqueues.map(
      (s): ExpressionSpecification => ["in", JSON.stringify(s), ["var", "q"]],
    );
    const any: ExpressionSpecification = found.length === 1 ? found[0]! : ["any", ...found];
    terms.push(["case", any, STATUS_BITS[status], 0]);
  }
  if (!terms.length) return ["literal", 0] as unknown as ExpressionSpecification;
  return terms.length === 1 ? terms[0]! : ["+", ...terms] as ExpressionSpecification;
}

function withQ(body: ExpressionSpecification): ExpressionSpecification {
  return ["let", "q", ["to-string", ["coalesce", ["get", "q"], ""]], body];
}

/** fill-color: solid colours; striped buildings are transparent here and drawn by the pattern. */
export function colorExpression(statuses: SubqueueStatuses): ExpressionSpecification {
  return withQ(["match", maskExpression(statuses),
    0, STATUS_COLORS.grey,
    1, STATUS_COLORS.green,
    2, STATUS_COLORS.yellow,
    4, STATUS_COLORS.red,
    8, STATUS_COLORS.grey,
    TRANSPARENT,
  ]);
}

/** fill-pattern: "stripes-<mask>"; masks that are not striped get a transparent image. */
export function patternExpression(statuses: SubqueueStatuses): ExpressionSpecification {
  return withQ(["image", ["concat", "stripes-", ["to-string", maskExpression(statuses)]]]);
}

/** Every image name patternExpression can return, with the statuses to stripe (empty: none). */
export function stripeImages(): { name: string; statuses: Status[] }[] {
  return Array.from({ length: 16 }, (_, mask) => ({
    name: `stripes-${mask}`,
    statuses: isStriped(mask) ? maskStatuses(mask) : [],
  }));
}
