// Pure: which alerts a new «є» report may set off, and where to look for them.
import {
  ALERT_LIMITS, cityForPoint, confirmedReturn, countsGroups, DATA_CITIES, distanceM, groupNumber,
  type Point, type PowerReport, REPORT_RULES,
  type ReturnMessage, type ScheduleGroups, type Subqueue, SUBQUEUES,
} from "@svitlomap/shared";
import { type AlertRow, type Box, sentKey } from "../db/alert-sending.ts";
import { boxAround } from "../reports/placement.ts";
import { ALERT_TIMES } from "./settings.ts";

export interface NewSpot extends Point { subqueue: Subqueue }

export interface Due { alert: AlertRow; subqueue: Subqueue; offAt: number; message: ReturnMessage }

const isSubqueue = (value: unknown): value is Subqueue => SUBQUEUES.includes(value as Subqueue);

export function alertSubqueues(text: string): Subqueue[] {
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? list.filter(isSubqueue) : [];
  } catch {
    return [];
  }
}

/** The smallest box holding every point within `metres` of any spot. */
export function boxAroundAll(spots: readonly Point[], metres: number): Box {
  const boxes = spots.map((spot) => boxAround(spot, metres));
  return {
    minLat: Math.min(...boxes.map((box) => box.minLat)),
    maxLat: Math.max(...boxes.map((box) => box.maxLat)),
    minLon: Math.min(...boxes.map((box) => box.minLon)),
    maxLon: Math.max(...boxes.map((box) => box.maxLon)),
  };
}

/**
 * Lines and subqueues near the new report where reports now confirm a return after an outage
 * that began later than their last message (`sent`, by sentKey), which is at least
 * `minGapMs` old. Only those the new report can have changed are checked. At most
 * `pushesPerReport`, newest outage first.
 */
export function dueReturns(
  alerts: readonly AlertRow[], spots: readonly NewSpot[], reports: readonly PowerReport[],
  groups: ScheduleGroups | null, sent: ReadonlyMap<string, string>, now: Date,
): Due[] {
  const due: Due[] = [];
  for (const alert of alerts) {
    for (const subqueue of alertSubqueues(alert.subqueues)) {
      const touched = spots.some((spot) =>
        spot.subqueue === subqueue && distanceM(spot, alert) <= REPORT_RULES.radiusM);
      if (!touched) continue;
      const found = confirmedReturn(reports, alert, subqueue, groups?.[subqueue] ?? null, now);
      if (!found) continue;
      const last = sent.get(sentKey(alert.deviceHash, alert.lineId, subqueue));
      const lastAt = last === undefined ? -Infinity : Date.parse(last);
      if (!(lastAt < found.offAt && lastAt <= now.getTime() - ALERT_TIMES.minGapMs)) continue;
      const message: ReturnMessage = {
        type: "return", lineId: alert.lineId, subqueue,
        ...(countsGroups(cityForPoint(alert, DATA_CITIES)?.id) && { group: groupNumber(subqueue) }),
        at: new Date(found.at).toISOString(),
      };
      due.push({ alert, subqueue, offAt: found.offAt, message });
    }
  }
  return due.sort((a, b) => b.offAt - a.offAt).slice(0, ALERT_LIMITS.pushesPerReport);
}
