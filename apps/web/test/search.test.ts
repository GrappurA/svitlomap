import type { AddressAnswer } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { lookUpAddress } from "../src/features/search/address-api.ts";
import { answerPoint, outagesText } from "../src/features/search/address-text.ts";

const reply = (status: number, body: string): typeof fetch =>
  async () => new Response(body, { status });

describe("lookUpAddress", () => {
  it.each([
    [404, "{}", "missing"], [400, "{}", "invalid"], [429, "{}", "busy"], [500, "{}", "failed"],
    [200, "<html>", "failed"], [200, "{}", "failed"],
    [200, '{"street":{"id":1},"subqueues":[]}', "found"],
  ])("reads %i %s as %s", async (status, body, kind) => {
    expect((await lookUpAddress(1, "5", reply(status, body))).kind).toBe(kind);
  });

  it("reports no network and encodes the house", async () => {
    let asked = "";
    const result = await lookUpAddress(7, "5/1 а", async (url) => {
      asked = String(url);
      throw new TypeError("offline");
    });
    expect(result.kind).toBe("offline");
    expect(asked).toBe("/api/address?street=7&house=5%2F1+%D0%B0&city=lviv");
  });
});

describe("address texts", () => {
  it("needs both coordinates", () => {
    expect(answerPoint({ lat: 49, lon: 24 } as AddressAnswer)).toEqual({ lat: 49, lon: 24 });
    expect(answerPoint({ lat: null, lon: 24 } as AddressAnswer)).toBeNull();
    expect(answerPoint({} as AddressAnswer)).toBeNull();
  });

  it("never shows an unknown schedule as no outages", () => {
    expect(outagesText(null)).toContain("невідомий");
    expect(outagesText([])).toContain("без відключень");
  });
});
