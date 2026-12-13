import { handleRequest } from "../src/http/router.ts";
import { fakeD1 } from "./fake-d1.ts";

export const NOW = new Date("2026-12-13T12:00:00Z");

export function setup() {
  const { db, sqlite } = fakeD1();
  sqlite.exec(`
    INSERT INTO streets VALUES (1, 'Городоцька', 'вулиця', 'городоцька'),
      (2, 'Шевченка Т.', 'проспект', 'шевченка'),
      (3, 'Крушельницького М.', 'вулиця', 'крушельницького мар''яна');
    INSERT INTO houses VALUES (1, '39-Б', '39Б', '2.1'), (1, '39-Б', '39Б', '1.1'),
      (2, '7', '7', '6.1');
    INSERT INTO places VALUES
      ('osm:node/1', 'A', 'cafe', 49.84, 24.03, NULL, 'osm'),
      ('overture:2', 'B', 'library', 49.90, 24.10, '24/7', 'overture');
  `);
  const call = async (path: string, init?: RequestInit, now = NOW) => {
    const request = new Request(`https://x${path}`, init);
    const response = await handleRequest(request, { DB: db }, now);
    return { status: response.status, body: (await response.json()) as any };
  };
  return { sqlite, call };
}
