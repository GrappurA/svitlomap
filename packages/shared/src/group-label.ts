// Чернівці counts its queues as groups 1 to 12, not 1.1 to 6.2. The app and the database hold
// them as the same twelve subqueues in order (group 1 is 1.1, 2 is 1.2, 12 is 6.2); only what
// people read, and the names of Svitlobot's files, use the numbers. The import does the same
// (scripts/import/cvoe/page.py).
import { cityById } from "./cities.ts";
import type { Subqueue } from "./types.ts";

/** Whether this city's queues are called «Група 8». */
export function countsGroups(cityId: string | null | undefined): boolean {
  return cityById(cityId)?.groups === true;
}

export function groupNumber(subqueue: Subqueue): number {
  const [queue, half] = subqueue.split(".").map(Number) as [number, number];
  return 2 * (queue - 1) + half;
}

/** What is printed after «Підчерга» or «Група». */
export function subqueueLabel(cityId: string | null | undefined, subqueue: Subqueue): string {
  return countsGroups(cityId) ? String(groupNumber(subqueue)) : subqueue;
}
