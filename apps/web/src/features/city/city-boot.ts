// The city at start, decided before the first screen: the test switch, the `/<city>` link, the
// saved choice. What is left to do after the screen is up (a check, an ask) waits in `takeNext`.
import { setCity } from "../../city-data/current-city.ts";
import { activeCitiesNow, applyTestCityParam } from "../../city-data/test-city.ts";
import { readChoice, writeChoice } from "../../state/city-choice.ts";
import { readPosition } from "../../state/last-position.ts";
import { cityFromPath, planStart, type StartNext } from "./start-city.ts";

let pending: StartNext = "none";

/** Sets the open city; returns its id. Call once, first thing at start. */
export function bootCity(): string {
  applyTestCityParam();
  const active = activeCitiesNow();
  const plan = planStart({
    link: cityFromPath(location.pathname, active), choice: readChoice(), active,
    fix: readPosition(), now: Date.now(),
  });
  if (plan.save) writeChoice(plan.save);
  setCity(plan.city);
  pending = plan.next;
  return plan.city;
}

/** What the start still has to do; given once (a second call, as in strict mode, gets "none"). */
export function takeNext(): StartNext {
  const next = pending;
  pending = "none";
  return next;
}
