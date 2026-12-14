// Work that may run after the answer is sent (ctx.waitUntil), the fetch it may use, and the
// edge cache for GET answers.
import type { Fetcher } from "../push/send.ts";
import type { EdgeCache } from "./edge-cache.ts";

export interface Background {
  waitUntil(promise: Promise<unknown>): void;
  fetch: Fetcher;
  cache?: EdgeCache;
}
