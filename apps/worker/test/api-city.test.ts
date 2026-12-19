// The API by city: Вінниця's rows answer only for city=vinnytsia; Lviv stays the default.
import { describe, expect, it } from "vitest";
import { NOW, setup } from "./setup-api.ts";

function twoCities() {
  const api = setup();
  api.sqlite.exec(`
    INSERT INTO streets (id, name, type, search, city) VALUES (300000001, 'Соборна', 'вулиця', 'соборна', 'vinnytsia');
    INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon, city) VALUES
      (300000001, '1', '1', '1.1', 49.233, 28.468, 'vinnytsia');
  `);
  const store = (city: string, json: string) => api.sqlite.prepare(
    "INSERT INTO schedules (city, date, source_updated_at, fetched_at, groups_json) VALUES (?, '2026-12-13', '2026-12-13 10:00', ?, ?)",
  ).run(city, NOW.toISOString(), json);
  store("lviv", JSON.stringify({ "1.1": [] }));
  store("vinnytsia", JSON.stringify({ "1.1": [{ from: "08:00", to: "10:00" }] }));
  return api;
}

describe("the API by city", () => {
  it("gives each city its own schedule; no city means Lviv", async () => {
    const api = twoCities();
    expect((await api.call("/api/schedule")).body.groups["1.1"]).toEqual([]);
    expect((await api.call("/api/schedule?city=vinnytsia")).body.groups["1.1"])
      .toEqual([{ from: "08:00", to: "10:00" }]);
    expect((await api.call("/api/schedule?city=test")).status).toBe(404);
  });

  it("finds a Вінниця address only in Вінниця, with Вінниця's hours", async () => {
    const api = twoCities();
    const found = await api.call("/api/address?street=300000001&house=1&city=vinnytsia");
    expect(found.status).toBe(200);
    expect(found.body.subqueues).toEqual([{ subqueue: "1.1", outages: [{ from: "08:00", to: "10:00" }] }]);
    expect((await api.call("/api/address?street=300000001&house=1")).status).toBe(404);
    expect((await api.call("/api/houses?street=300000001&city=vinnytsia")).body).toEqual(["1"]);
    expect((await api.call("/api/houses?street=300000001")).body).toEqual([]);
  });
});
