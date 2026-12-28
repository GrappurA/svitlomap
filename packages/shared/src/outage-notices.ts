// Outages the power company lists by address: emergencies, emergency limits and planned works.
// They are apart from the schedule by підчерга (docs/vinnytsia-outages-plan.md).

export type NoticeKind = "emergency" | "limits" | "planned" | "switching";

export interface OutageNotice {
  id: string;
  kind: NoticeKind;
  from: string;             // "YYYY-MM-DD HH:MM" Kyiv
  until: string | null;     // the company's promise, same form; null: none given
  confirmed: boolean;       // false only for planned works the company has not confirmed
  points: [number, number][]; // [lat, lon] of the houses we could place
  city?: string;            // set by the app: whose list it came from
}

/** GET /api/outages?city=<id> */
export interface OutagesAnswer {
  fetchedAt: string | null; // ISO 8601 UTC; null: never read, so nothing is known
  notices: OutageNotice[];
}

/** Cities whose company publishes such lists. */
export const OUTAGE_CITIES: readonly string[] = ["vinnytsia", "khmelnytskyi", "lviv", "poltava"];

/** Whose lists they are, and that company's name for its limits of the network. */
export const OUTAGE_SOURCES: Readonly<Record<string, { company: string; limits: string }>> = {
  vinnytsia: { company: "Вінницяобленерго", limits: "Аварійні обмеження" },
  khmelnytskyi: { company: "Хмельницькобленерго", limits: "Мережеві обмеження" },
  lviv: { company: "Львівобленерго", limits: "Графік аварійних відключень" },
  poltava: { company: "Полтаваобленерго", limits: "Графік аварійних відключень" },
};

const HOUR = 3_600_000;
/** The company often closes a notice late, so it stays a while after the promised time. */
export const LATE_MS = 3 * HOUR;
/** A notice with no promised time is not believed for longer than this. */
export const OPEN_END_MS = 24 * HOUR;
/** Planned works are shown this long before they start. */
export const AHEAD_MS = 72 * HOUR;
/** A copy older than this says nothing about now. */
export const NOTICES_FRESH_MS = HOUR;

/** Kyiv stamps as numbers, only for comparing with each other. */
export const stampMs = (stamp: string): number => Date.parse(`${stamp.replace(" ", "T")}:00Z`);

export type NoticeState = "now" | "ahead" | "over";

/** `now`: a Kyiv stamp (kyivStamp). */
export function noticeState(
  { kind, from, until }: Pick<OutageNotice, "kind" | "from" | "until">, now: string,
): NoticeState {
  const at = stampMs(now);
  const start = stampMs(from);
  if (at < start) return start - at <= AHEAD_MS ? "ahead" : "over";
  // Planned works end on time; a late one becomes an emergency notice of its own.
  const end = until === null ? start + OPEN_END_MS : stampMs(until) + (kind === "planned" ? 0 : LATE_MS);
  return at < end ? "now" : "over";
}

export function noticesFresh(fetchedAt: string | null, now: Date): boolean {
  return fetchedAt !== null && now.getTime() - Date.parse(fetchedAt) < NOTICES_FRESH_MS;
}
