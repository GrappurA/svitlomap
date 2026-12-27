// Pure: what is said about the company's own outages at one house.
import {
  distanceM, kyivStamp, noticeState, type OutageNotice, OUTAGE_SOURCES, stampMs,
} from "@svitlomap/shared";
import type { Point } from "./contracts.ts";

export interface NoticeLine { id: string; now: boolean; text: string; company: string }

/** A notice with no city is from the first such list, Вінниця's. */
const sourceOf = (notice: OutageNotice) => OUTAGE_SOURCES[notice.city ?? "vinnytsia"]!;

const TITLES = {
  emergency: "Аварійне відключення", planned: "Планові роботи",
  switching: "Оперативні перемикання",
} as const;

/** House positions are the same on both sides, so this only allows for rounding. */
const SAME_HOUSE_M = 3;
/** A house marked by hand is the middle of its outline, a little off ours. */
const MARKED_HOUSE_M = 10;

const nowStamp = (now: Date) => kyivStamp(now.toISOString())!;

/** «16:55», or «27.12 16:55» on another day than `day`. */
function time(stamp: string, day: string): string {
  const [date, clock] = stamp.split(" ") as [string, string];
  return date === day ? clock : `${date.slice(8)}.${date.slice(5, 7)} ${clock}`;
}

export function noticeText(notice: OutageNotice, now: Date): string {
  const at = nowStamp(now);
  const today = at.slice(0, 10);
  const { kind, from, until } = notice;
  if (kind === "planned") {
    const end = until ? `–${time(until, from.slice(0, 10))}` : "";
    return `${TITLES.planned}: ${time(from, today)}${end}${notice.confirmed ? "" : " (ще не підтверджено)"}`;
  }
  const title = kind === "limits" ? sourceOf(notice).limits : TITLES[kind];
  const start = `${title} з ${time(from, today)}`;
  if (!until) return start;
  return stampMs(until) >= stampMs(at)
    ? `${start}, обіцяють увімкнути до ${time(until, today)}`
    : `${start}, мали ввімкнути до ${time(until, today)}`;
}

/** The notices for a house, those on now first. `isHere`: how the house is recognised. */
export function houseNotices(
  notices: readonly OutageNotice[], isHere: (point: Point) => boolean, now: Date,
): NoticeLine[] {
  const at = nowStamp(now);
  return notices
    .map((notice) => ({ notice, state: noticeState(notice, at) }))
    .filter(({ notice, state }) => state !== "over" && notice.points.some(([lat, lon]) => isHere({ lat, lon })))
    .sort((a, b) => Number(b.state === "now") - Number(a.state === "now")
      || a.notice.from.localeCompare(b.notice.from))
    .map(({ notice, state }) => ({
      id: notice.id, now: state === "now", text: noticeText(notice, now),
      company: sourceOf(notice).company,
    }));
}

export const atPoint = (house: Point, marked = false) => (point: Point) =>
  distanceM(house, point) <= (marked ? MARKED_HOUSE_M : SAME_HOUSE_M);

/** Where the power is off now by the company's list: one point per house. */
export function offNow(notices: readonly OutageNotice[], now: Date): [number, number][] {
  const at = nowStamp(now);
  const points = notices.filter((one) => noticeState(one, at) === "now").flatMap((one) => one.points);
  return [...new Map(points.map((point) => [point.join(), point])).values()];
}
