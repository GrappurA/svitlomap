import { describe, expect, it } from "vitest";
// @ts-expect-error a plain build script without types
import { splitBuildings } from "../scripts/split-buildings.mjs";

const building = (id: number, q?: string[]) => ({ type: "Feature", id, properties: q ? { q } : {} });
const ids = (part: { features: { id: number }[] }) => part.features.map((f) => f.id);

describe("splitBuildings", () => {
  it("puts every building in exactly one file, by whether it has a subqueue", () => {
    const { listed, unlisted } = splitBuildings({
      type: "FeatureCollection",
      features: [building(1, ["1.1"]), building(2), building(3, []), building(4, ["1.1", "2.2"])],
    });
    expect(ids(listed)).toEqual([1, 4]);
    expect(ids(unlisted)).toEqual([2, 3]);
  });

  it("moves a building to the first file once an import gives it a subqueue", () => {
    const { listed, unlisted } = splitBuildings({
      type: "FeatureCollection", features: [building(2, ["3.1"])],
    });
    expect(ids(listed)).toEqual([2]);
    expect(ids(unlisted)).toEqual([]);
  });
});
