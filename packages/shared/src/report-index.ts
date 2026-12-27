// Reports grouped once per list, so a map update does not scan the whole feed for every place.
// Groups are remembered by the list object: never change a list after passing it to the rules.
import type { CrowdReport, PowerReport, SocketReport } from "./report-types.ts";
import type { Subqueue } from "./types.ts";

function groupedBy<T, K>(key: (item: T) => K): (items: readonly T[], wanted: K) => readonly T[] {
  const known = new WeakMap<readonly T[], Map<K, T[]>>();
  return (items, wanted) => {
    let groups = known.get(items);
    if (!groups) {
      groups = new Map();
      for (const item of items) {
        const held = groups.get(key(item));
        if (held) held.push(item);
        else groups.set(key(item), [item]);
      }
      known.set(items, groups);
    }
    return groups.get(wanted) ?? [];
  };
}

export const reportsOfSubqueue =
  groupedBy<PowerReport, Subqueue | null>((report) => report.subqueue);
export const socketsOfPlace = groupedBy<SocketReport, string>((report) => report.placeId);
export const crowdsOfPlace = groupedBy<CrowdReport, string>((report) => report.placeId);
