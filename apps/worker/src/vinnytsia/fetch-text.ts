// One GET for the Вінниця comparison job, with a timeout and a size cap.
import type { Fetcher } from "../schedule/loe-client.ts";

const TIMEOUT_MS = 15_000;
const USER_AGENT = "SvitloMap/1.0 (+https://svitlomap.online)";

export async function fetchText(fetcher: Fetcher, url: string, maxChars: number): Promise<string> {
  const response = await fetcher(url, {
    headers: { "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const text = await response.text();
  if (text.length > maxChars) throw new Error("response too large");
  return text;
}
