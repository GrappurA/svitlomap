// Work that may run after the answer is sent (ctx.waitUntil), and the fetch it may use.
import type { Fetcher } from "../push/send.ts";

export interface Background {
  waitUntil(promise: Promise<unknown>): void;
  fetch: Fetcher;
}
