import { handleRequest } from "../src/http/router.ts";
import { fakeD1 } from "./fake-d1.ts";

export const NOW = new Date("2026-12-13T12:00:00Z");

export function setup() {
  const { db, sqlite } = fakeD1();
  sqlite.exec(`
    INSERT INTO streets (id, name, type, search) VALUES (1, 'Городоцька', 'вулиця', 'городоцька'),
      (2, 'Шевченка Т.', 'проспект', 'шевченка'),
      (3, 'Крушельницького М.', 'вулиця', 'крушельницького мар''яна');
    INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon) VALUES (1, '39-Б', '39Б', '2.1', NULL, NULL),
      (1, '39-Б', '39Б', '1.1', 49.83, 24.0), (2, '7', '7', '6.1', NULL, NULL);
    INSERT INTO places VALUES
      ('osm:node/1', 'A', 'cafe', 49.84, 24.03, NULL, 'osm'),
      ('overture:2', 'B', 'library', 49.90, 24.10, '24/7', 'overture');
  `);
  const send = (path: string, init?: RequestInit, now = NOW) =>
    handleRequest(new Request(`https://x${path}`, init), { DB: db }, now);
  const call = async (path: string, init?: RequestInit, now = NOW) => {
    const response = await send(path, init, now);
    return { status: response.status, body: (await response.json()) as any };
  };
  return { db, sqlite, call, send };
}

export function setupSchedule() {
  const api = setup();
  const addSchedule = (date: string, json: string) =>
    api.sqlite.prepare("INSERT INTO schedules (date, source_updated_at, fetched_at, groups_json) VALUES (?, ?, ?, ?)")
      .run(date, `${date} 14:01`, NOW.toISOString(), json);
  const succeededAt = (at: string) =>
    api.sqlite.prepare("INSERT INTO fetch_state VALUES (1, ?, ?, NULL)").run(at, at);
  return { ...api, addSchedule, succeededAt };
}
