// Schedule pushes with lines in two cities: each line reads its own city's hours.
import { afterEach, describe, expect, it, vi } from "vitest";
import { ENDPOINT } from "./setup-alerts.ts";
import { groups, kyiv, off, setupSchedulePush, TODAY, TOMORROW } from "./setup-schedule-push.ts";

afterEach(() => vi.restoreAllMocks());

describe("schedule pushes across cities", () => {
  it("gives a Вінниця line Вінниця's 1.1 and a Lviv line Lviv's, in one push", async () => {
    const api = setupSchedulePush();
    api.addLine("h1", "L", ["1.1"]);
    api.addLine("h1", "V", ["1.1"], ENDPOINT, [null, null], "vinnytsia");
    api.store(TODAY, groups(), kyiv("14:00"));
    api.store(TODAY, groups(), kyiv("14:00"), "vinnytsia");
    api.store(TOMORROW, groups({ "1.1": [off("08:00", "10:00")] }), kyiv("14:05"));
    api.store(TOMORROW, groups({ "1.1": [off("18:00", "20:00")] }), kyiv("14:05"), "vinnytsia");
    expect(await api.run(kyiv("14:10"))).toEqual([expect.objectContaining({
      type: "tomorrow", date: TOMORROW,
      lines: [{ lineId: "L", periods: [off("08:00", "10:00")] },
        { lineId: "V", periods: [off("18:00", "20:00")] }],
    })]);
  });

  it("waits for Вінниця's tomorrow when only Lviv has published it", async () => {
    const api = setupSchedulePush();
    api.addLine("h1", "V", ["1.1"], ENDPOINT, [null, null], "vinnytsia");
    api.store(TODAY, groups(), kyiv("14:00"), "vinnytsia");
    api.store(TOMORROW, groups({ "1.1": [off("08:00", "10:00")] }), kyiv("14:05"));
    expect(await api.run(kyiv("14:10"))).toEqual([]);
  });
});
