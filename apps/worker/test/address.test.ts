import { describe, expect, it, vi } from "vitest";
import { NOW, setup } from "./setup-api.ts";

vi.spyOn(console, "error").mockImplementation(() => {});

const address = (street: number, house: string) =>
  `/api/address?street=${street}&house=${encodeURIComponent(house)}`;

function setupSchedule() {
  const api = setup();
  const addSchedule = (date: string, json: string) =>
    api.sqlite.prepare("INSERT INTO schedules VALUES (?, ?, ?, ?)")
      .run(date, `${date} 14:01`, NOW.toISOString(), json);
  const succeededAt = (at: string) =>
    api.sqlite.prepare("INSERT INTO fetch_state VALUES (1, ?, ?, NULL)").run(at, at);
  return { ...api, addSchedule, succeededAt };
}

describe("GET /api/address", () => {
  it("returns all subqueues with today's outages", async () => {
    const { call, addSchedule, succeededAt } = setupSchedule();
    const groups = { "1.1": [], "2.1": [{ from: "17:30", to: "20:00" }] };
    addSchedule("2026-12-13", JSON.stringify(groups));
    succeededAt("2026-12-13T11:30:00.000Z");
    expect(await call(address(1, "39 б"))).toEqual({
      status: 200,
      body: {
        street: { id: 1, name: "Городоцька", type: "вулиця" },
        house: "39-Б",
        date: "2026-12-13",
        subqueues: [
          { subqueue: "1.1", outages: [] },
          { subqueue: "2.1", outages: [{ from: "17:30", to: "20:00" }] },
        ],
        sourceUpdatedAt: "2026-12-13 14:01",
        lastSuccessAt: "2026-12-13T11:30:00.000Z",
        stale: false,
      },
    });
  });

  it("is unknown and stale without a schedule", async () => {
    const { body } = await setup().call(address(2, "7"));
    expect(body.subqueues).toEqual([{ subqueue: "6.1", outages: null }]);
    expect(body).toMatchObject({ sourceUpdatedAt: null, lastSuccessAt: null, stale: true });
  });

  it("does not use another day's schedule, by the Kyiv date", async () => {
    const { call, addSchedule } = setupSchedule();
    addSchedule("2026-12-13", JSON.stringify({ "6.1": [] }));
    const { body } = await call(address(2, "7"), undefined, new Date("2026-12-13T22:30:00Z"));
    expect(body.date).toBe("2026-12-14");
    expect(body.subqueues[0].outages).toBeNull();
  });

  it("is unknown when the schedule is damaged or cannot be read", async () => {
    const { sqlite, call, addSchedule } = setupSchedule();
    addSchedule("2026-12-13", "{broken");
    expect((await call(address(2, "7"))).body.subqueues[0].outages).toBeNull();
    sqlite.exec("DROP TABLE schedules");
    expect((await call(address(2, "7"))).body.subqueues[0].outages).toBeNull();
  });

  it.each([
    ["/api/address?street=1&house=40", 404],
    ["/api/address?street=99&house=7", 404],
    ["/api/address?street=abc&house=7", 400],
    ["/api/address?street=1", 400],
    ["/api/address?house=7", 400],
  ])("%s gives %i", async (path, status) => {
    const result = await setup().call(path);
    expect(result.status).toBe(status);
    expect(result.body.error).toBeTypeOf("string");
  });
});
