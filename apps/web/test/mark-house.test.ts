import { describe, expect, it, vi } from "vitest";
import { type AlertSteps, reconcile } from "../src/features/lines/alerts/alert-actions.ts";
import { type AlertRecords, dueNow, RENEW_MS } from "../src/features/lines/alerts/alert-model.ts";
import { markLine, parseLines, type SavedLine } from "../src/features/lines/line-model.ts";
import { markButton, markOf, refusal } from "../src/features/lines/mark-house.ts";
import type { PostResult } from "../src/state/report-api.ts";

const here = { lat: 49.785, lon: 23.87 };
const line: SavedLine = { id: "a", name: "Дім", label: "вулиця Шкільна (Оброшине), 5", subqueues: ["4.2"] };
const [marked] = markLine([line], "a", here) as [SavedLine];

describe("which building can be the house", () => {
  it("accepts the same підчерга, one of several, and a grey building", () => {
    expect(refusal({ ...here, subqueues: ["4.2"] }, ["4.2"])).toBeNull();
    expect(refusal({ ...here, subqueues: ["1.1", "4.2"] }, ["4.2", "5.1"])).toBeNull();
    expect(refusal({ ...here, subqueues: [] }, ["4.2"])).toBeNull();
  });

  it("refuses another підчерга and says which, and a place off the map", () => {
    const { point, problem } = markOf({ ...here, subqueues: ["3.1"] }, ["4.2"]);
    expect(point).toBeNull();
    expect(problem).toContain("3.1");
    expect(problem).toContain("4.2");
    expect(refusal({ lat: 50.45, lon: 30.5, subqueues: [] }, ["4.2"])).not.toBeNull();
  });

  it("keeps only the building's position", () => {
    expect(markOf({ ...here, subqueues: ["4.2"], id: 7 } as never, ["4.2"]))
      .toEqual({ point: here, problem: null });
  });
});

describe("the marked point on a saved address", () => {
  it("is kept with its flag and leaves other addresses alone", () => {
    const lines = markLine([line, { ...line, id: "b" }], "a", here);
    expect(lines[0]).toEqual({ ...line, point: here, marked: true });
    expect(lines[1]).toEqual({ ...line, id: "b" });
    expect(parseLines(JSON.stringify(lines))).toEqual(lines);
  });

  it("reads addresses saved before, and drops a flag without a point", () => {
    const old = { ...line, point: here };
    expect(parseLines(JSON.stringify([old]))).toEqual([old]);
    expect(parseLines(JSON.stringify([{ ...line, marked: true }]))).toEqual([line]);
    expect(parseLines(JSON.stringify([{ ...old, marked: "yes" }]))).toEqual([old]);
  });

  it("offers marking only where it makes sense", () => {
    expect(markButton(line)).toBe("Позначити будинок на карті");
    expect(markButton(marked)).toBe("Змінити будинок");
    expect(markButton({ ...line, point: here })).toBeNull();
  });
});

describe("alerts already on when the house is marked", () => {
  const NOW = Date.parse("2026-12-15T10:00:00Z");
  const sub = { endpoint: "https://push/1", p256dh: "p", auth: "s" };
  function sync(result: PostResult) {
    const held: { records: AlertRecords } = {
      records: { a: dueNow({ endpoint: sub.endpoint, at: NOW - 1000 }, NOW) },
    };
    const post = vi.fn(async () => result);
    const off = vi.fn(async (): Promise<PostResult> => ({ ok: true }));
    const steps: AlertSteps = {
      device: () => "d", permission: () => "granted", now: () => NOW, outdated: async () => false,
      key: async () => "k", subscribe: async () => sub, existing: async () => sub, post, off,
      lines: () => [marked], records: () => held.records,
      save: (next) => { held.records = next; return true; },
    };
    return { held, post, off, run: () => reconcile(steps) };
  }

  it("sends the new point at once", async () => {
    const { held, post, run } = sync({ ok: true });
    await run();
    expect(post).toHaveBeenCalledWith(expect.objectContaining({
      line: { id: "a", ...here, subqueues: ["4.2"], city: "lviv" },
    }));
    expect(held.records.a).toEqual({ endpoint: sub.endpoint, at: NOW });
  });

  it.each(["offline", "rate_limited"] as const)(
    "stays on and due when the server answers %s", async (problem) => {
      const { held, off, run } = sync({ ok: false, problem });
      await run();
      expect(off).not.toHaveBeenCalled();
      expect(held.records.a!.endpoint).toBe(sub.endpoint);
      expect(NOW - held.records.a!.at!).toBeGreaterThanOrEqual(RENEW_MS);
    });

  it("never makes an old record look newer", () => {
    const old = { endpoint: "e", at: NOW - 3 * RENEW_MS };
    expect(dueNow(old, NOW)).toEqual(old);
    expect(dueNow({ endpoint: null, at: null }, NOW)).toEqual({ endpoint: null, at: null });
  });
});
