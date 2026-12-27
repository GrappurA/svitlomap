// Pure: what one post of a company's channel says about ГАВ and СГАВ. Each company has its own
// wording, so only that wording counts: explainers, news and ГОП notices say nothing.
import { kyivStamp } from "./svitlobot-parse.ts";

export type GavKind = "gav" | "sgav";
export type GavCity = "lviv" | "poltava";

export interface Quantity {
  groups: number[] | null; // the group numbers, when the post names them
  count: number;
  added: boolean;          // «додатково»: on top of those already named
}

export type GavEvent =
  | { kind: GavKind; type: "start"; since: string; quantity: Quantity | null } // since: Kyiv stamp
  | { kind: GavKind; type: "cancel"; quantity: Quantity | null }               // null: everything
  | { kind: GavKind; type: "keep" };                                          // still on

export const GAV_CHANNELS: Readonly<Record<GavCity, { channel: string; company: string }>> = {
  lviv: { channel: "lvivoblenergo", company: "Львівобленерго" },
  poltava: { channel: "poltavaOE", company: "Полтаваобленерго" },
};

const ALL_GROUPS = 10;
const kindOf = (word: string): GavKind => (/СГАВ|СпецГАВ/i.test(word) ? "sgav" : "gav");
const numbers = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

function quantityOf(text: string): Quantity | null {
  const added = /додатков/i.test(text);
  if (/в повному обсязі/i.test(text)) return { groups: numbers(1, ALL_GROUPS), count: ALL_GROUPS, added };
  // «(1-5 черга)», «6-10 черги», «з 6 по 10»; a clock time has a colon beside its digits.
  const range = /(?<![\d:])(\d{1,2})\s*(?:-|–|по)\s*(\d{1,2})(?![\d:])/.exec(text);
  const from = Number(range?.[1]), to = Number(range?.[2]);
  if (range && from >= 1 && to >= from && to <= ALL_GROUPS) {
    return { groups: numbers(from, to), count: to - from + 1, added };
  }
  const count = Number(/(?<![\d:])(\d{1,2})\s*черг/i.exec(text)?.[1]);
  return count >= 1 && count <= ALL_GROUPS ? { groups: null, count, added } : null;
}

/** «HH:MM» said in the post, as a stamp; a time after the posting belongs to the day before. */
function stampFrom(clock: RegExpExecArray | null, at: string): string {
  const posted = kyivStamp(at)!;
  if (!clock) return posted;
  const [day, time] = posted.split(" ") as [string, string];
  const said = `${clock[1]!.padStart(2, "0")}:${clock[2]}`;
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  const date = minutes(said) > minutes(time) + 60
    ? new Date(Date.parse(day) - 86_400_000).toISOString().slice(0, 10)
    : day;
  return `${date} ${said}`;
}

const NAME = "(СпецГАВ|ДСГАВ|СГАВ|ГАВ)";
/** Emoji and marks a notice may open with; not \W, which takes Cyrillic letters too. */
const LEAD = "[^\\p{L}\\p{N}]*";
const POLTAVA_STARTS = [
  new RegExp(`^${LEAD}В області застосовано ${NAME}`, "u"),
  new RegExp(`^О \\d{1,2}:\\s?\\d{2} застосовано ${NAME}`),
  new RegExp(`^\\d{1,2} \\S+ \\d{4} року з \\d{1,2}:\\d{2} в Полтавській області (?:був|було) застосован\\S* ${NAME}`),
];
const POLTAVA_END = new RegExp(`^${LEAD}${NAME} скасовано`, "u");

function poltava(text: string, at: string): GavEvent[] {
  const ended = POLTAVA_END.exec(text);
  if (ended) {
    // The headline says «скасовано» also for a part: what is cancelled is in the sentences after it.
    const clauses = text.split(/(?<=[.!])\s+/).slice(1).filter((one) => /скас|відмін/i.test(one));
    if (!clauses.length) return [{ kind: kindOf(ended[1]!), type: "cancel", quantity: null }];
    return clauses.map((clause) => ({
      kind: /ГАВ/.test(clause) ? kindOf(clause) : kindOf(ended[1]!),
      type: "cancel" as const, quantity: quantityOf(clause),
    }));
  }
  const started = POLTAVA_STARTS.map((pattern) => pattern.exec(text)).find(Boolean);
  if (!started) return [];
  const clock = /(?:^|\s)(?:О|о|Об|об|з)\s+(\d{1,2}):\s?(\d{2})/.exec(text);
  return [{ kind: kindOf(started[1]!), type: "start", since: stampFrom(clock, at), quantity: quantityOf(text) }];
}

/** A notice is short; a longer text explains or retells. A start may carry the ways to find one's group. */
const LVIV_MAX_CHARS = 900;
const LVIV_MAX_START_CHARS = 1_500;
const REGION = /у Львові (?:та|і|й) (?:в )?області|на Львівщині|у Львівській області/i;
/** A part of the region only: the city must not be warned by it. */
const PART = /район|північн|південн|східн|західн|окрем(?:их|і|ій) /i;
const EMERGENCY = "(?:аварійн\\S*\\s+(?:відключен|вимкнен)|ГАВ)";
const LVIV_ON = new RegExp(`(?:введен\\S*|запроваджен\\S*|застосован\\S*|діють)\\s[^.!]{0,80}?(?:${EMERGENCY}|графік\\S* аварійн)`, "i");
/** «будуть скасовані» is a promise, not an end. «Замість аварійних діють погодинні» is an end. */
const LVIV_OFF = new RegExp(
  `(?<!будуть )(?:скасован|відмінен)[^.!]{0,80}?(?:аварійн|ГАВ)|${EMERGENCY}[^.!]{0,60}?(?<!будуть )(?<!не )(?:скасован|відмінен)`
  + "|замість (?:графік\\S* )?аварійн", "i");
const LVIV_MORE = /оновлена інформація[^.]{0,120}(?:ГАВ|аварійн)|введен\S* додатков[^.]{0,80}(?:ГАВ|аварійн)/i;
/** An edited post: what stands after «UPD.» is newer than the old text left below it. */
const UPDATE = new RegExp(`^${LEAD}UPD[.:]?\\s*([^.!]*[.!]?)`, "iu");

const sentences = (text: string) => text.split(/(?<=[.!?])\s+/);

function lvivNotice(text: string, at: string): GavEvent[] {
  if (text.length > LVIV_MAX_START_CHARS || PART.test(text)) return [];
  const kind = kindOf(text);
  const short = text.length <= LVIV_MAX_CHARS;
  if (short && LVIV_OFF.test(text)) {
    // A part of the groups is not the end, and these posts do not say how many are left.
    return [{ kind, type: /черг/i.test(text) ? "keep" : "cancel", quantity: null } as GavEvent];
  }
  if (short && LVIV_MORE.test(text)) return [{ kind, type: "keep" }];
  // The order, what was done and where, all in one sentence: an explainer spreads them out.
  const starts = sentences(text)
    .some((one) => /за розпорядженням/i.test(one) && LVIV_ON.test(one) && REGION.test(one));
  if (!starts) return [];
  const clock = /сьогодні з (\d{1,2}):(\d{2})/i.exec(text);
  return [{ kind, type: "start", since: stampFrom(clock, at), quantity: null }];
}

function lviv(text: string, at: string): GavEvent[] {
  const update = UPDATE.exec(text);
  if (!update) return lvivNotice(text, at);
  const news = lvivNotice(update[1]!, at);
  if (news.some((event) => event.type === "cancel")) return news;
  const old = lvivNotice(text.slice(update[0].length).trim(), at);
  // Anything else it says of the cuts is not understood: better no warning than a false one.
  return news.length || !/аварійн|ГАВ/i.test(update[1]!) ? old : [];
}

export function gavEvents(city: GavCity, text: string, at: string): GavEvent[] {
  return city === "lviv" ? lviv(text, at) : poltava(text, at);
}
