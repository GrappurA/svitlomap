import { useSyncExternalStore } from "react";
import { appUpdate } from "../state/app-update.ts";

const Spinner = () => <span className="spinner" aria-hidden="true" />;

/** A spinner while a new version downloads, then a button: a tap reloads the app into it. */
export function UpdateButton() {
  const state = useSyncExternalStore(appUpdate.subscribe, appUpdate.getState);
  if (state === "none") return null;
  if (state === "downloading") {
    return <p className="update-download" role="status"><Spinner />Завантажую оновлення…</p>;
  }
  const updating = state === "updating";
  return (
    <button className="primary update-button" onClick={appUpdate.update} disabled={updating}>
      {updating ? <><Spinner />Оновлюю…</> : "Оновити застосунок"}
    </button>
  );
}
