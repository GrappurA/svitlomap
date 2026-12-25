// Pure rules and texts of marking a saved address's house on the map.
import { inServiceArea, type Subqueue } from "@svitlomap/shared";
import type { PickedBuilding, Point } from "../../app/contracts.ts";
import { queueWords } from "../../city-data/queue-words.ts";
import type { SavedLine } from "./line-model.ts";

export const MARK_TEXTS = {
  start: "Позначити будинок на карті",
  change: "Змінити будинок",
  title: "Ваш будинок",
  hint: "Наблизьте карту й торкніться свого будинку.",
  ask: "Це ваш будинок?",
  yes: "Так",
  other: "Обрати інший",
  cancel: "Скасувати",
} as const;

/** The button on a saved address: none when its house was found by its number. */
export function markButton(line: SavedLine): string | null {
  if (!line.point) return MARK_TEXTS.start;
  return line.marked ? MARK_TEXTS.change : null;
}

/** Why a building cannot be this address's house; null when it can. One with no known підчерга
 *  (grey) is accepted: it may well be the right one. */
export function refusal(building: PickedBuilding, subqueues: readonly Subqueue[]): string | null {
  if (!inServiceArea(building)) return "Цей будинок за межами карти. Оберіть інший.";
  const known = building.subqueues;
  if (!known.length || known.some((subqueue) => subqueues.includes(subqueue))) return null;
  const { on, label } = queueWords(); // the map shows the address's own city
  return `Цей будинок ${on} ${known.map(label).join(", ")}, а ваша адреса — ${on.split(" ")[0]} ` +
    `${subqueues.map(label).join(", ")}. Оберіть інший.`;
}

/** What the last tap gave: a house to confirm, a refusal, or nothing yet. */
export type Mark = { point: Point | null; problem: string | null };

export const NO_MARK: Mark = { point: null, problem: null };

export function markOf(building: PickedBuilding, subqueues: readonly Subqueue[]): Mark {
  const problem = refusal(building, subqueues);
  const { lat, lon } = building;
  return problem ? { point: null, problem } : { point: { lat, lon }, problem: null };
}
