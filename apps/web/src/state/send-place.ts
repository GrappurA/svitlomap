// Adding one place: connection, then the POST, then a fresh feed so it shows at once.
// The steps are passed in, so this can be tested.
import type { PlaceRequest } from "@svitlomap/shared";
import type { AddPlaceOutcome, NewPlace } from "../app/contracts.ts";
import type { PostPlaceResult } from "./place-api.ts";

export interface SendPlaceSteps {
  online(): boolean;
  device(): string;
  post(request: PlaceRequest): Promise<PostPlaceResult>;
  refresh(): Promise<void>;
}

export async function sendPlace(place: NewPlace, steps: SendPlaceSteps): Promise<AddPlaceOutcome> {
  if (!steps.online()) return { ok: false, problem: "offline" };
  const result = await steps.post({ device: steps.device(), ...place });
  if (!result.ok) return result;
  await steps.refresh();
  return result;
}
