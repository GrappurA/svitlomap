// Every 15 minutes: read both Вінниця hours sources, compare today and tomorrow, keep the result
// (docs/vinnytsia-compare-plan.md). Run on the user's PC by scripts/vinnytsia-compare/run.ts, since
// svitlo.live refuses Workers. Nothing here reaches users or the Lviv run.
import {
  compareDay, countMatches, kyivDate, svitlobotGroups, svitlobotUpdatedAt, worstMatch,
} from "@svitlomap/shared";
import { deleteOldCompareRows, saveCompareRun } from "../db/vinnytsia-compare.ts";
import type { Fetcher } from "../schedule/loe-client.ts";
import { fetchSvitlobot } from "./svitlobot-client.ts";
import { fetchSvitloLive } from "./svitlolive-client.ts";

const COMPARE_EVERY_MIN = 15; // .github/workflows/vinnytsia-compare.yml

const nextDay = (day: string) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

const failure = (name: string, result: PromiseSettledResult<unknown>) =>
  result.status === "rejected" ? `${name}: ${(result.reason as Error)?.message ?? result.reason}` : null;

export async function runVinnytsiaCompare(db: D1Database, fetcher: Fetcher, now: Date) {
  const [bot, live] = await Promise.allSettled([fetchSvitlobot(fetcher), fetchSvitloLive(fetcher)]);
  const errors = [failure("svitlobot", bot), failure("svitlo.live", live)].filter(Boolean);
  const error = errors.length ? errors.join("; ") : null;
  const today = kyivDate(now);
  const parts: string[] = [];
  for (const [label, day] of [["today", today], ["tomorrow", nextDay(today)]] as const) {
    const main = bot.status === "fulfilled" ? svitlobotGroups(bot.value, day) : null;
    const backup = live.status === "fulfilled" ? live.value.get(day) ?? null : null;
    const matches = compareDay(main, backup, error !== null);
    const summary = worstMatch(matches);
    const added = await saveCompareRun(db, {
      day,
      svitlobotUpdatedAt: bot.status === "fulfilled" ? svitlobotUpdatedAt(bot.value) : null,
      svitlobot: main && JSON.stringify(main),
      svitlolive: backup && JSON.stringify(backup),
      matches: JSON.stringify(matches),
      summary,
      error,
    }, now);
    parts.push(`${label} ${summary} (${countMatches(matches)})${added ? " new" : ""}`);
  }
  console.log(`vinnytsia compare: ${parts.join(", ")}${error ? `; ${error}` : ""}`);
  if (now.getUTCMinutes() < COMPARE_EVERY_MIN) await deleteOldCompareRows(db, now);
}
