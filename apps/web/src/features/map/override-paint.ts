// Pure paint expressions for report overrides on the buildings layers.
//
// An overridden building carries feature state OVERRIDE_KEY: its mask with reports applied.
// fill-color and fill-opacity can read feature state, so solid colours switch without touching
// the source. fill-pattern cannot (MapLibre allows only zoom and feature there), so overridden
// buildings that must be striped are drawn by one more pattern layer on the same source,
// picked by id; it holds at most a few hundred buildings and only changes when that set does.
import type { ExpressionSpecification, FilterSpecification } from "maplibre-gl";
import { STATUS_COLORS } from "../../app/status-style.ts";
import { TRANSPARENT, isStriped } from "./building-paint.ts";
import { FADE_END, FADE_START } from "./map-zoom.ts";

export const OVERRIDE_KEY = "m";

/** The override mask, or -1 when the building follows the schedule. */
const overrideMask: ExpressionSpecification =
  ["to-number", ["coalesce", ["feature-state", OVERRIDE_KEY], -1]];

/** fill-color: the override's solid colour (transparent if striped), else the schedule's. */
export function withOverrideColor(schedule: ExpressionSpecification): ExpressionSpecification {
  return ["match", overrideMask,
    -1, schedule,
    0, STATUS_COLORS.grey,
    1, STATUS_COLORS.green,
    2, STATUS_COLORS.yellow,
    4, STATUS_COLORS.red,
    8, STATUS_COLORS.grey,
    TRANSPARENT,
  ];
}

/** fill-opacity of the schedule's stripes: fades in like fadeIn, hidden when overridden. */
export function scheduleStripeOpacity(value: number): ExpressionSpecification {
  return ["interpolate", ["linear"], ["zoom"],
    FADE_START, 0,
    FADE_END, ["case", ["==", overrideMask, -1], value, 0],
  ];
}

/** Overridden buildings whose new mask is striped, grouped by mask. */
export function stripedOverrides(masks: ReadonlyMap<number, number>): Map<number, number[]> {
  const groups = new Map<number, number[]>();
  for (const [id, mask] of masks) {
    if (!isStriped(mask)) continue;
    const ids = groups.get(mask);
    if (ids) ids.push(id);
    else groups.set(mask, [id]);
  }
  for (const ids of groups.values()) ids.sort((a, b) => a - b);
  return new Map([...groups].sort((a, b) => a[0] - b[0]));
}

/** A stable text for a set of striped overrides, to skip layer updates that change nothing. */
export function stripedKey(groups: ReadonlyMap<number, number[]>): string {
  return JSON.stringify([...groups]);
}

/** Filter of the override stripes layer; matches nothing when there are none. */
export function overrideStripeFilter(groups: ReadonlyMap<number, number[]>): FilterSpecification {
  const ids = [...groups.values()].flat();
  return ["in", ["id"], ["literal", ids]] as FilterSpecification;
}

/** fill-pattern of the override stripes layer: "stripes-<mask>" by id. */
export function overrideStripePattern(groups: ReadonlyMap<number, number[]>): ExpressionSpecification {
  if (!groups.size) return ["image", "stripes-0"];
  const arms = [...groups].flatMap(([mask, ids]) => [ids, `stripes-${mask}`]);
  return ["image", ["match", ["id"], ...arms, "stripes-0"]] as ExpressionSpecification;
}
