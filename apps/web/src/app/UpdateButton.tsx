import { useSyncExternalStore } from "react";
import { appUpdate } from "../state/app-update.ts";

/** A spinner while a new version downloads, then a button: a tap reloads the app into it. */
export function UpdateButton() {
  const state = useSyncExternalStore(appUpdate.subscribe, appUpdate.getState);
  if (state === "none" || state === "updating") return null; // the update screen covers the app
  if (state === "downloading") {
    return <p className="update-download" role="status"><span className="spinner" aria-hidden="true" />Завантажую оновлення…</p>;
  }
  return (
    <button className="primary update-button" onClick={appUpdate.update}>
      Оновити застосунок
    </button>
  );
}
