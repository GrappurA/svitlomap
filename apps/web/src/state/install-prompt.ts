// The browser's offer to install the app (Android Chrome and others), kept until the user taps.
// No browser code here: app/catch-install-offer.ts reports the offer.
export type InstallState = "none" | "ready" | "asking" | "installed";

/** Opens the system's install window; true when the user agreed. */
export type AskInstall = () => Promise<boolean>;

export function createInstallPrompt() {
  let state: InstallState = "none";
  let ask: AskInstall | null = null;
  const listeners = new Set<() => void>();
  const asking = () => state === "asking";

  const set = (next: InstallState) => {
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
    offered(next: AskInstall) {
      ask = next;
      if (state !== "asking") set("ready");
    },
    installed() {
      ask = null;
      set("installed");
    },
    /** The user's tap. An offer works once; the browser may make another one later. */
    async install() {
      if (state !== "ready" || !ask) return;
      const use = ask;
      ask = null;
      set("asking");
      const agreed = await use().catch(() => false);
      if (agreed) set("installed");
      else if (asking()) set(ask ? "ready" : "none");
    },
  };
}

export const installPrompt = createInstallPrompt();
