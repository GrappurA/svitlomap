import type { AddressAnswer } from "@svitlomap/shared";
import { describe, expect, it } from "vitest";
import { draftSummary } from "../src/features/lines/line-model.ts";
import type { Lookup } from "../src/features/search/address-api.ts";
import { answerDraft } from "../src/features/search/address-text.ts";
import { lookupMessage, needsManual, NO_HOUSES } from "../src/features/search/lookup-rules.ts";

const street: AddressAnswer["street"] = { id: 1, name: "Зелена", type: "вулиця" };
const answer = {
  street, house: "5", lat: 49.8, lon: 24, subqueues: [{ subqueue: "3.1", outages: null }],
} as AddressAnswer;
const found: Lookup = { kind: "found", answer };
const empty: Lookup = { kind: "found", answer: { ...answer, subqueues: [] } };

describe("choosing the підчерга by hand", () => {
  const state = { streetsFailed: false, streetUnknown: false, noHouses: false, result: null };
  it("is not offered before a search, after an answer or for a mistyped number", () => {
    for (const result of [null, found, { kind: "invalid" } as const]) {
      expect(needsManual({ ...state, result })).toBe(false);
    }
  });

  it("is offered when the lookup cannot answer, and the message says so", () => {
    for (const kind of ["missing", "busy", "offline", "failed"] as const) {
      expect(needsManual({ ...state, result: { kind } })).toBe(true);
      expect(lookupMessage({ kind })).toContain("вручну");
    }
    expect(needsManual({ ...state, result: empty })).toBe(true);
    expect(lookupMessage(empty)).toContain("вручну");
    expect(needsManual({ ...state, streetsFailed: true })).toBe(true);
    expect(needsManual({ ...state, streetUnknown: true })).toBe(true);
  });

  it("is offered at once for a street with no listed houses", () => {
    expect(needsManual({ ...state, noHouses: true })).toBe(true);
    expect(needsManual({ ...state, noHouses: true, result: { kind: "invalid" } })).toBe(true);
    expect(NO_HOUSES).toContain("вручну");
    expect(lookupMessage(null, true)).toBe(NO_HOUSES);
    expect(lookupMessage({ kind: "missing" }, true)).toBe(NO_HOUSES);
    expect(lookupMessage({ kind: "offline" }, true)).toBe(lookupMessage({ kind: "offline" }));
    expect(lookupMessage(null)).toBeNull();
  });
});

describe("the address to save", () => {
  it("keeps the point and what was asked", () => {
    const draft = answerDraft(answer)!;
    expect(draft).toEqual({
      subqueues: ["3.1"], label: "вулиця Зелена, 5", point: { lat: 49.8, lon: 24 },
      asked: { street, house: "5" },
    });
    expect(draftSummary(draft)).toBe("вулиця Зелена, 5 · підчерга 3.1");
    expect(answerDraft({ ...answer, subqueues: [] })).toBeNull();
  });

  it("does not say a bare підчерга twice", () => {
    expect(draftSummary({ subqueues: ["3.1"], label: "Підчерга 3.1", point: null, asked: null }))
      .toBe("Підчерга 3.1");
  });
});
