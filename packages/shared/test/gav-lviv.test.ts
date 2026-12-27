// Real posts of t.me/lvivoblenergo, in full: the evening of 2025-10-16, edited posts and local breakdowns.
import { describe, expect, it } from "vitest";
import { gavEvents } from "../src/gav-events.ts";
import type { ChannelPost } from "../src/gav-posts.ts";
import { alertsOf, applyPost, type GavState } from "../src/gav-rules.ts";
import posts from "./fixtures/lviv-gav-posts.json";

const byId = (id: number): ChannelPost => (posts as ChannelPost[]).find((one) => one.id === id)!;
const eventsOf = (id: number) => gavEvents("lviv", byId(id).text, byId(id).at);

describe("Львів, real posts", () => {
  it("warns from 18:30 through the added groups until the cancellation", () => {
    let state: GavState = {};
    for (const id of [2689, 2690, 2691, 2692]) {
      state = applyPost("lviv", state, byId(id));
      expect(state.gav).toMatchObject({ since: "2025-10-16 18:30", postId: id });
    }
    expect(alertsOf(state, new Date("2025-10-16T19:00:00Z"))).toHaveLength(1);
    expect(applyPost("lviv", state, byId(2694))).toEqual({});
  });

  it.each([2772, 2881])("post %i, edited: the «UPD» on top ends it, the old text under it does not", (id) => {
    expect(eventsOf(id)).toEqual([{ kind: "gav", type: "cancel", quantity: null }]);
  });

  it.each([2831, 2832, 2914, 3002, 3003])("post %i, a part of the region or a breakdown, says nothing", (id) => {
    expect(eventsOf(id)).toEqual([]);
  });
});
