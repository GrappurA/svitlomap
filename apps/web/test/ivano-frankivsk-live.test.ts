// Івано-Франківськ is live: an ordinary user gets it without the test switch.
import { activeCities, cityById, cityForPoint } from "@svitlomap/shared";
import { expect, it } from "vitest";
import { aboutLines } from "../src/features/about/about-cities.ts";
import { cityFromPath, switchTarget } from "../src/features/city/start-city.ts";
import { groupLines } from "../src/features/lines/line-groups.ts";

const ID = "ivano-frankivsk";
const PLAIN = activeCities(false);
const point = cityById(ID)!.center;

it("is listed, opened by its link and found by the phone's place", () => {
  expect(PLAIN.map((city) => city.id)).toEqual(["lviv", "vinnytsia", ID, "khmelnytskyi"]);
  expect(cityFromPath(`/${ID}`, PLAIN)).toBe(ID);
  expect(cityForPoint(point, PLAIN)?.id).toBe(ID);
  expect(switchTarget("lviv", point, PLAIN)).not.toBeNull();
  const line = { id: "a", name: "Дім", label: "x", subqueues: ["1.1" as const], city: ID };
  expect(groupLines([line], "lviv", PLAIN)).toMatchObject([{ id: ID, canOpen: true }]);
});

it("has About lines naming Світлобот and its power company", () => {
  const text = aboutLines(ID).flat().join(" ");
  expect(text).toContain("Графіки: Світлобот.");
  expect(text).toContain("«Прикарпаттяобленерго»");
});
