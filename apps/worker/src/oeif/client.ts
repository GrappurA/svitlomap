// Прикарпаттяобленерго's hours feed, the one its page svitlo.oe.if.ua uses: one small answer per
// subqueue, always in full (it gives no ETag).
import { type OeifAnswer, parseOeif, type Subqueue, SUBQUEUES } from "@svitlomap/shared";
import type { Fetcher } from "../schedule/loe-client.ts";

const BASE_URL = "https://be-svitlo.oe.if.ua/schedule-by-queue";
const MAX_CHARS = 20_000; // an answer is about 200 bytes
const TIMEOUT_MS = 15_000;
const USER_AGENT = "SvitloMap/1.0 (+https://svitlomap.online)";

export interface OeifRead {
  answers: OeifAnswer[];
  raw: Record<string, unknown>; // each subqueue's answer as given
}

async function fetchOne(fetcher: Fetcher, group: Subqueue) {
  try {
    const response = await fetcher(`${BASE_URL}?queue=${group}`, {
      headers: { "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    if (text.length > MAX_CHARS) throw new Error("response too large");
    const json: unknown = JSON.parse(text);
    const answer = parseOeif(json, group);
    if (!answer) throw new Error(`not a schedule: ${text.slice(0, 200)}`);
    return { answer, json };
  } catch (cause) {
    throw new Error(`${group}: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
}

/** All 12 subqueues. Throws when any of them fails. */
export async function readOeif(fetcher: Fetcher): Promise<OeifRead> {
  const all = await Promise.all(SUBQUEUES.map((group) => fetchOne(fetcher, group)));
  return {
    answers: all.map((one) => one.answer),
    raw: Object.fromEntries(all.map((one) => [one.answer.group, one.json])),
  };
}
