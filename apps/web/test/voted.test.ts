import { describe, expect, it } from "vitest";
import { hasVoted, liveVotes, markVoted } from "../src/state/voted-store.ts";
import { homePoint, type SavedLine } from "../src/features/lines/line-model.ts";

const NOW = 1_000_000_000;
const MIN = 60_000;

describe("votes", () => {
  it("hides a spot for five minutes", () => {
    markVoted("building:1", NOW);
    expect(hasVoted("building:1", NOW + 4 * MIN)).toBe(true);
    expect(hasVoted("building:2", NOW + 4 * MIN)).toBe(false);
    expect(hasVoted("building:1", NOW + 5 * MIN)).toBe(false);
  });

  it("ignores damaged data", () => {
    expect(liveVotes("x", NOW)).toEqual({});
    expect(liveVotes({ a: "1", b: NOW + MIN, c: NOW }, NOW)).toEqual({ c: NOW });
  });
});

describe("homePoint", () => {
  const line = (name: string, point: SavedLine["point"]): SavedLine =>
    ({ id: name, name, label: "", subqueues: ["1.1"], point });
  const a = { lat: 49.8, lon: 24.0 };
  const b = { lat: 49.9, lon: 24.1 };

  it("prefers the line named «Дім»", () => {
    expect(homePoint([line("Робота", a), line(" дім ", b)])).toEqual(b);
  });

  it("else takes the first line with a point", () => {
    expect(homePoint([line("Дім", null), line("Робота", a)])).toEqual(a);
    expect(homePoint([line("Дім", null)])).toBeNull();
    expect(homePoint([])).toBeNull();
  });
});
