// The log line each delivered group writes: counts and kinds, never a phone or a line.
import { describe, expect, it } from "vitest";
import type { PushJob } from "../src/push/job.ts";
import { summaryLine } from "../src/push/deliver.ts";

const job = (payload: unknown, endpoint = "https://web.push.apple.com/secret"): PushJob => ({
  subscription: { endpoint, p256dh: "key", auth: "auth" }, payload, expiresAt: 0,
  claim: { table: "schedule", id: "c", records: [{ deviceHash: "dev", kind: "today", key: "k" }] },
});

describe("push summary line", () => {
  it("counts results and kinds", () => {
    const jobs = [
      job({ type: "today_changed", lines: [{ lineId: "line-x" }] }), job({ type: "today_changed" }),
      job({ type: "warning" }), job(null),
    ];
    const line = summaryLine(jobs, ["sent", "refused", "sent"], { expired: 1, done: 0 });
    expect(line).toBe("pushes: sent 2, refused 1, expired 1 · today_changed 2, warning 1, unknown 1");
    expect(line).not.toMatch(/apple|secret|dev|line-x/);
  });

  it("says when nothing was left to send", () => {
    expect(summaryLine([job({ type: "tomorrow" })], [], { expired: 0, done: 1 }))
      .toBe("pushes: already sent 1 · tomorrow 1");
  });
});
