// The nearest list, address results and send messages with reports.
import {
  type MapPlace, type PowerReport, type ReportFeed, type ScheduleGroups, SUBQUEUES,
} from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import {
  LINE_NOT_FOUND, outcomeMessage, placeReason, SEND_MESSAGES, SENT_MESSAGE,
} from "../src/app/report-text.ts";
import { rankNearest } from "../src/features/places/nearest.ts";
import { addressState } from "../src/features/search/address-status.ts";

const now = new Date("2026-12-14T12:00:00+02:00");
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

const groups = Object.fromEntries(SUBQUEUES.map((key) => [key, []])) as unknown as ScheduleGroups;
groups["3.1"] = [{ from: "11:00", to: "15:00" }];

const here = { lat: 49.8, lon: 24 };
const EMPTY: ReportFeed = { power: [], sockets: [], crowds: [], places: [] };

const place = (id: string, lat: number, extra: Partial<MapPlace> = {}): MapPlace => ({
  id, name: id, category: "cafe", lat, lon: 24, openingHours: null, source: "osm",
  subqueues: ["1.1"], generator: false, ...extra,
});

const power = (value: "on" | "off", device: number, subqueue: "1.1" | "3.1"): PowerReport =>
  ({ subqueue, buildingId: 1, ...here, value, device, at: ago(device) });

describe("rankNearest with reports", () => {
  const places = [
    place("sockets-off", 49.8001),
    place("sockets-on", 49.8005, { subqueues: ["3.1"] }),
    place("scheduled", 49.801),
    place("red", 49.8002, { subqueues: ["3.1"] }),
  ];
  const ids = (feed: ReportFeed) =>
    rankNearest(places, here, groups, feed, now).map((item) => item.place.id);

  it("drops broken sockets and counts working ones as powered", () => {
    const feed: ReportFeed = {
      ...EMPTY,
      sockets: [
        { placeId: "sockets-off", value: "off", at: ago(5) },
        { placeId: "sockets-on", value: "on", at: ago(5) },
      ],
    };
    expect(ids(feed)).toEqual(["sockets-on", "scheduled", "red"]);
  });

  it("brings a place back when a socket report is over 3 hours old", () => {
    const feed: ReportFeed =
      { ...EMPTY, sockets: [{ placeId: "sockets-off", value: "off", at: ago(181) }] };
    expect(ids(feed)).toContain("sockets-off");
  });

  it("orders and colours by confirmed power reports, with the reason", () => {
    const feed: ReportFeed = { ...EMPTY, power: [power("on", 1, "3.1"), power("on", 2, "3.1")] };
    const found = rankNearest(places, here, groups, feed, now);
    expect(found.map((item) => item.place.id))
      .toEqual(["sockets-off", "red", "sockets-on", "scheduled"]);
    expect(found[1]!.state.status).toBe("green");
    expect(placeReason(found[1]!.state, now)).toBe("За повідомленнями людей, останнє 1 хв тому");
    expect(placeReason(found[0]!.state, now)).toBeNull();
  });
});

describe("addressState", () => {
  const off: ReportFeed = { ...EMPTY, power: [power("off", 1, "1.1"), power("off", 2, "1.1")] };

  it("shows confirmed reports near the address", () => {
    const state = addressState(here, ["1.1"], groups, off, now);
    expect(state.status).toBe("red");
    expect(state.verdicts.map((v) => v.kind)).toEqual(["confirmed"]);
  });

  it("keeps the schedule without coordinates, or for reports of another subqueue", () => {
    expect(addressState(null, ["1.1"], groups, off, now))
      .toMatchObject({ status: "green", verdicts: [], socket: null });
    expect(addressState(here, ["3.1"], groups, off, now))
      .toMatchObject({ status: "red", until: "15:00", verdicts: [] });
  });

  it("stays unknown without subqueues", () => {
    expect(addressState(here, [], groups, off, now).status).toBe("grey");
  });
});

describe("outcomeMessage", () => {
  it("has its own words for a line with no house near", () => {
    const refused = { ok: false, problem: "not_found" } as const;
    expect(outcomeMessage(refused, LINE_NOT_FOUND)).toBe(LINE_NOT_FOUND);
    expect(outcomeMessage(refused)).toBe(SEND_MESSAGES.not_found);
    expect(outcomeMessage({ ok: false, problem: "offline" }, LINE_NOT_FOUND))
      .toBe(SEND_MESSAGES.offline);
    expect(outcomeMessage({ ok: true }, LINE_NOT_FOUND)).toBe(SENT_MESSAGE);
  });
});
