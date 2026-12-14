// The app's place sender: real connection, device ID and POST, then a fresh feed.
import { useCallback } from "react";
import type { AddPlace } from "../app/contracts.ts";
import { deviceId } from "./device-id.ts";
import { postPlace } from "./place-api.ts";
import { sendPlace } from "./send-place.ts";

export function useAddPlace(refresh: (fresh: boolean) => Promise<void>): AddPlace {
  return useCallback((place) => sendPlace(place, {
    online: () => navigator.onLine,
    device: deviceId,
    post: postPlace,
    refresh: () => refresh(true),
  }), [refresh]);
}
