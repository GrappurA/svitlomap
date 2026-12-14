import type { MapPlace } from "@svitlomap/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { postPlace } from "../src/state/place-api.ts";
import { sendPlace, type SendPlaceSteps } from "../src/state/send-place.ts";

const request = { device: "d", name: "Кава", category: "other" as const, lat: 49.84, lon: 24.03 };
const made: MapPlace = {
  id: "user:x", name: "Кава", category: "other", lat: 49.84, lon: 24.03, openingHours: null,
  source: "user", subqueues: ["1.1"], generator: false,
};
const answer = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

afterEach(() => vi.unstubAllGlobals());

describe("postPlace", () => {
  it("reads the new place from a 201", async () => {
    answer(201, made);
    expect(await postPlace(request)).toEqual({ ok: true, place: made });
  });

  it.each([
    [422, { error: "outside_area" }, "outside_area"],
    [429, { error: "rate_limited" }, "rate_limited"],
    [500, { error: "internal error" }, "failed"],
    [201, {}, "failed"],
  ])("reads %d %j as %s", async (status, body, problem) => {
    answer(status, body);
    expect(await postPlace(request)).toEqual({ ok: false, problem });
  });

  it("says offline when the request cannot be made", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("no network"); }));
    expect(await postPlace(request)).toEqual({ ok: false, problem: "offline" });
  });
});

describe("sendPlace", () => {
  const { device: _device, ...place } = request;
  const steps = (extra: Partial<SendPlaceSteps> = {}) => ({
    online: () => true,
    device: () => "d",
    post: vi.fn(async () => ({ ok: true as const, place: made })),
    refresh: vi.fn(async () => {}),
    ...extra,
  });

  it("posts with the device ID, then refreshes the feed", async () => {
    const used = steps();
    expect(await sendPlace(place, used)).toEqual({ ok: true, place: made });
    expect(used.post).toHaveBeenCalledWith(request);
    expect(used.refresh).toHaveBeenCalledOnce();
  });

  it("sends nothing offline", async () => {
    const used = steps({ online: () => false });
    expect(await sendPlace(place, used)).toEqual({ ok: false, problem: "offline" });
    expect(used.post).not.toHaveBeenCalled();
  });

  it("does not refresh after a refusal", async () => {
    const used = steps({ post: vi.fn(async () => ({ ok: false as const, problem: "rate_limited" as const })) });
    expect(await sendPlace(place, used)).toEqual({ ok: false, problem: "rate_limited" });
    expect(used.refresh).not.toHaveBeenCalled();
  });
});
