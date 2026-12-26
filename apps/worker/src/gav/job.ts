// Reads a company's public Telegram preview once and stores what is on (docs/gav-warning-plan.md).
import { GAV_CHANNELS, type GavCity, readChannelPage, replayPage } from "@svitlomap/shared";
import { loadGav, saveGav } from "../db/city-alerts.ts";
import type { Fetcher } from "../schedule/loe-client.ts";

const TIMEOUT_MS = 15_000;
const MAX_CHARS = 1_000_000;
export const USER_AGENT = "SvitloMap/1.0 (+https://svitlomap.online)";

/** Throws on a page that could not be read; the stored row is then left as it was. */
export async function updateGav(city: GavCity, db: D1Database, fetcher: Fetcher, now: Date): Promise<void> {
  const { channel } = GAV_CHANNELS[city];
  const response = await fetcher(`https://t.me/s/${channel}`, {
    headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const html = await response.text();
  if (html.length > MAX_CHARS) throw new Error("too large");
  const posts = readChannelPage(html, channel);
  const { state } = await loadGav(db, city);
  await saveGav(db, city, now.toISOString(), replayPage(city, posts, state, now));
}
