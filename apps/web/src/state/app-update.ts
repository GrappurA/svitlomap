// Whether a new version of the app is downloading or waiting, and switching to it when the user asks.
// No browser code here: app/register-sw.ts reports the version and does the switch.
export type UpdateState = "none" | "downloading" | "ready" | "updating";

/** After this long without a reload the button can be tapped again. */
export const UPDATE_TIMEOUT_MS = 10_000;

export function createAppUpdate() {
  let state: UpdateState = "none";
  let apply: () => void = () => {};
  const listeners = new Set<() => void>();

  const set = (next: UpdateState) => {
    if (next === state) return;
    state = next;
    for (const listener of listeners) listener();
  };

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    /** A new version began to download. One already waiting keeps its button. */
    downloading() {
      if (state === "none") set("downloading");
    },
    /** The download ended without a version to switch to. */
    downloadFailed() {
      if (state === "downloading") set("none");
    },
    /** A new version is downloaded; `switchOver` activates it and reloads the page. */
    ready(switchOver: () => void) {
      apply = switchOver;
      if (state === "none" || state === "downloading") set("ready");
    },
    /** The user's tap. Further taps do nothing until the timeout. */
    update() {
      if (state !== "ready") return;
      set("updating");
      setTimeout(() => set("ready"), UPDATE_TIMEOUT_MS);
      apply();
    },
  };
}

export const appUpdate = createAppUpdate();
