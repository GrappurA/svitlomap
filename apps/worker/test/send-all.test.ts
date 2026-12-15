import { describe, expect, it } from "vitest";
import { PUSHES_AT_ONCE, sendAll } from "../src/push/send-all.ts";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("sendAll", () => {
  it("never runs more than the limit at once and keeps the order", async () => {
    const items = Array.from({ length: 50 }, (_, n) => n);
    const started: number[] = [];
    let running = 0;
    let most = 0;
    const results = await sendAll(items, async (n) => {
      started.push(n);
      most = Math.max(most, ++running);
      for (let i = 0; i <= n % 3; i++) await tick(); // some take longer than others
      running--;
      return n * 2;
    });
    expect(most).toBe(PUSHES_AT_ONCE);
    expect(started).toEqual(items);
    expect(results).toEqual(items.map((n) => n * 2));
  });

  it("takes fewer items than the limit, or none", async () => {
    expect(await sendAll([1, 2], async (n) => n)).toEqual([1, 2]);
    expect(await sendAll([], async (n) => n)).toEqual([]);
  });
});
