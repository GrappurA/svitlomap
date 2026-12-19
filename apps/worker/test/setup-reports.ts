// A database with houses and places around one spot, and helpers to send reports.
import { NOW, setup } from "./setup-api.ts";

export const DEVICE = "0b6c6f2e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
export const OTHER = "9f8e7d6c-5b4a-4c3d-9e2f-1a0b9c8d7e6f";
/** About 55 m north of the house at 49.84, 24.03. */
export const PHONE = { lat: 49.8405, lon: 24.03 };
export const BUILDING = {
  type: "building", buildingId: 77, lat: 49.84, lon: 24.03, subqueues: ["1.1", "2.1"],
};

export const minutes = (at: Date, n: number) => new Date(at.getTime() + n * 60_000);

export function setupReports() {
  const api = setup();
  api.sqlite.exec(`
    INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon) VALUES (1, '1', '1', '1.1', 49.84, 24.03), (1, '1', '1', '2.1', 49.84, 24.03),
      (1, '5', '5', '3.1', 49.842, 24.03), (2, '9', '9', '1.1', 49.86, 24.03);
    INSERT INTO user_places VALUES ('user:1', 'Нова', 'other', 49.8401, 24.0301, '["4.2"]',
      'h', '2026-12-13T11:00:00.000Z');
  `);

  const post = (body: unknown, { ip = "203.0.113.5", now = NOW, type = "application/json" } = {}) =>
    api.call("/api/reports", {
      method: "POST",
      headers: { "content-type": type, "cf-connecting-ip": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }, now);

  const report = (target: unknown, extra: Record<string, unknown> = {}) =>
    ({ device: DEVICE, phone: PHONE, value: "on", target, ...extra });

  const table = (name: string) => api.sqlite.prepare(`SELECT * FROM ${name}`).all() as any[];
  return { ...api, post, report, table };
}
