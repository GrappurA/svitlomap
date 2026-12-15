import { useSyncExternalStore } from "react";
import { appUpdate } from "../state/app-update.ts";

/** Shown when a new version is downloaded and waiting; a tap reloads the app into it. */
export function UpdateButton() {
  const state = useSyncExternalStore(appUpdate.subscribe, appUpdate.getState);
  if (state === "none") return null;
  const updating = state === "updating";
  return (
    <button className="primary update-button" onClick={appUpdate.update} disabled={updating}>
      {updating ? "Оновлюю…" : "Оновити застосунок"}
    </button>
  );
}
