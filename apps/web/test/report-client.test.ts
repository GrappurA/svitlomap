import type { ReportedPlace, ReportRequest, ReportTarget } from "@svitlomap/shared";
import { describe, expect, it, vi } from "vitest";
import type { SendProblem } from "../src/app/contracts.ts";
import {
  SEND_MESSAGES, ago, mainVerdict, placeReason, placeStatusLabel, reportedLabel, verdictNote,
} from "../src/app/report-text.ts";
import { uuidFromBytes } from "../src/state/device-id.ts";
import { readRefusal } from "../src/state/report-api.ts";
import { EMPTY_FEED, feedKey, parseFeed } from "../src/state/report-feed.ts";
import { type SendSteps, sendReport } from "../src/state/send-report.ts";

const NOW = new Date("2026-12-13T12:00:00Z");
const minutesAgo = (m: number) => NOW.getTime() - m * 60_000;

const power = {
  subqueue: "1.1", buildingId: 7, lat: 49.84, lon: 24.03, value: "on", device: 1,
  at: "2026-12-13T11:55:00Z",
};
const socket = { placeId: "osm:1", value: "off", at: "2026-12-13T11:00:00Z" };
const userPlace = {
  id: "user:x", name: "Кава", category: "other", lat: 49.8, lon: 24, openingHours: null,
  source: "user", subqueues: ["2.1"], generator: false,
};

describe("parseFeed", () => {
  it("reads a good feed as it is", () => {
    const feed = { power: [power], sockets: [socket], crowds: [socket], places: [userPlace] };
    expect(parseFeed(JSON.parse(JSON.stringify(feed)))).toEqual(feed);
  });

  it.each([null, 5, "x", [], {}, { power: "no" }])("refuses %j", (value) => {
    expect(parseFeed(value)).toBeNull();
  });

  it("drops damaged entries and keeps the rest", () => {
    const feed = parseFeed({
      power: [power, { ...power, subqueue: "9.9" }, { ...power, at: "nope" }, { ...power, lat: "1" },
        { ...power, subqueue: null, buildingId: null }, null],
      sockets: [socket, { ...socket, value: "maybe" }],
      places: [userPlace, { ...userPlace, category: "shop" }, { ...userPlace, subqueues: ["x"] }],
    });
    expect(feed?.power).toHaveLength(2);
    expect(feed?.sockets).toEqual([socket]);
    expect(feed?.places).toHaveLength(1);
  });

  it("gives equal keys for equal data only", () => {
    const a = parseFeed({ power: [power], sockets: [], crowds: [], places: [] })!;
    const b = parseFeed({ power: [power], sockets: [], crowds: [], places: [] })!;
    expect(feedKey(a)).toBe(feedKey(b));
    expect(feedKey(a)).not.toBe(feedKey(EMPTY_FEED));
  });
});

describe("device ID", () => {
  it("makes a version 4 UUID the server accepts", () => {
    const id = uuidFromBytes(new Uint8Array(16).fill(255));
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe("readRefusal", () => {
  it("knows each ReportError and nothing else", () => {
    expect(readRefusal({ error: "too_far" })).toBe("too_far");
    expect(readRefusal({ error: "rate_limited" })).toBe("rate_limited");
    expect(readRefusal({ error: "internal error" })).toBe("failed");
    expect(readRefusal(null)).toBe("failed");
  });
});

describe("sendReport", () => {
  const target: ReportTarget = {
    type: "building", buildingId: 7, lat: 49.84, lon: 24.03, subqueues: ["1.1"],
  };
  const phone = { lat: 49.8401, lon: 24.0301 };

  function steps(part: Partial<SendSteps> = {}): SendSteps {
    return {
      online: () => true,
      position: async () => ({ ok: true, point: phone }),
      device: () => "dev",
      post: vi.fn(async () => ({ ok: true }) as const),
      refresh: vi.fn(async () => {}),
      ...part,
    };
  }

  it("sends the phone position with the target, then refreshes", async () => {
    const s = steps();
    expect(await sendReport("off", target, s)).toEqual({ ok: true });
    const request: ReportRequest = { device: "dev", phone, value: "off", target };
    expect(s.post).toHaveBeenCalledWith(request);
    expect(s.refresh).toHaveBeenCalledOnce();
  });

  it("stops early when offline or without a position", async () => {
    const offline = steps({ online: () => false });
    expect(await sendReport("on", target, offline)).toEqual({ ok: false, problem: "offline" });
    expect(offline.post).not.toHaveBeenCalled();
    const denied = steps({ position: async () => ({ ok: false, problem: "location_denied" }) });
    expect(await sendReport("on", target, denied))
      .toEqual({ ok: false, problem: "location_denied" });
    expect(denied.post).not.toHaveBeenCalled();
  });

  it("passes a refusal on and does not refresh", async () => {
    const s = steps({ post: async () => ({ ok: false, problem: "too_far" }) });
    expect(await sendReport("on", target, s)).toEqual({ ok: false, problem: "too_far" });
    expect(s.refresh).not.toHaveBeenCalled();
  });
});

describe("report texts", () => {
  it("has a Ukrainian message for every problem", () => {
    const problems: SendProblem[] = [
      "bad_request", "too_far", "not_found", "too_large", "rate_limited", "offline", "failed",
      "location_insecure", "location_unsupported", "location_denied", "location_failed",
    ];
    for (const problem of problems) expect(SEND_MESSAGES[problem]).toMatch(/[а-яіїє]/i);
  });

  it.each([[0, "щойно"], [5, "5 хв тому"], [60, "1 год тому"], [65, "1 год 5 хв тому"]])(
    "says %i minutes as %s", (m, text) => expect(ago(minutesAgo(m), NOW)).toBe(text),
  );

  it("labels verdicts", () => {
    expect(verdictNote({ kind: "none" }, NOW)).toBeNull();
    expect(verdictNote({ kind: "unconfirmed", value: "off", newestAt: minutesAgo(3) }, NOW))
      .toBe("Непідтверджено: «немає світла», 3 хв тому");
    expect(verdictNote({ kind: "disputed", newestAt: minutesAgo(3) }, NOW)).toMatch(/^Спірно/);
    const confirmed = { kind: "confirmed", value: "on", newestAt: minutesAgo(1), until: 0 } as const;
    expect(verdictNote(confirmed, NOW)).toBe("За повідомленнями людей, останнє 1 хв тому");
    expect(reportedLabel({ status: "green", until: null }, confirmed)).toBe("світло є");
    expect(reportedLabel({ status: "red", until: "18:00" }, { kind: "none" }))
      .toBe("без світла, увімкнуть о 18:00");
  });

  it("picks the verdict that says most", () => {
    const lone = { kind: "unconfirmed", value: "on", newestAt: minutesAgo(1) } as const;
    const tie = { kind: "disputed", newestAt: minutesAgo(9) } as const;
    expect(mainVerdict([lone, tie])).toBe(tie);
    expect(mainVerdict([])).toEqual({ kind: "none" });
  });

  it("explains a place's colour, sockets first", () => {
    const base: ReportedPlace = { status: "red", until: null, socket: null, verdicts: [], seats: null };
    const off: ReportedPlace = { ...base, socket: { value: "off", at: minutesAgo(10) } };
    expect(placeStatusLabel(off)).toBe("розетки не працюють");
    expect(placeReason(off, NOW)).toBe("За повідомленням відвідувача, 10 хв тому");
    const confirmed = { kind: "confirmed", value: "off", newestAt: minutesAgo(2), until: 0 } as const;
    const reported: ReportedPlace = { ...base, verdicts: [confirmed] };
    expect(placeStatusLabel(reported)).toBe("світла немає");
    const scheduled: ReportedPlace = { status: "green", until: "18:00", socket: null, verdicts: [], seats: null };
    expect(placeStatusLabel(scheduled)).toBe("світло є до 18:00");
    expect(placeReason(scheduled, NOW)).toBeNull();
  });
});
