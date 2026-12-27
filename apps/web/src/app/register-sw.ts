// Installs the service worker. A new version is used from the next start of the app, or at
// once when the user taps «Оновити застосунок» (UpdateButton.tsx).
import { registerSW } from "virtual:pwa-register";
import { appUpdate } from "../state/app-update.ts";
import { followDownloads } from "./follow-downloads.ts";
import { updateScreen } from "./update-screen.ts";

let reloading = false;
function reloadOnce(): void {
  if (reloading) return;
  reloading = true;
  updateScreen.reach("takenOver");
  location.reload();
}

/** Lets the waiting version take over, then reloads into it. */
async function switchToNewVersion(): Promise<void> {
  updateScreen.start();
  const { serviceWorker } = navigator;
  // The plugin's own reload is skipped when the page was opened without a service worker.
  serviceWorker.addEventListener("controllerchange", reloadOnce, { once: true });
  const waiting = (await serviceWorker.getRegistration())?.waiting;
  if (waiting) waiting.postMessage({ type: "SKIP_WAITING" });
  else reloadOnce(); // it has already taken over
}

const switchOver = () => void switchToNewVersion().catch(() => {});

export function registerServiceWorker(): void {
  // Back to «ready» after a tap: the new version did not take over in time.
  appUpdate.subscribe(() => {
    if (appUpdate.getState() === "ready") updateScreen.cancel();
  });
  registerSW({
    immediate: true,
    onNeedRefresh: () => appUpdate.ready(switchOver),
    onNeedReload: reloadOnce,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      followDownloads(registration, appUpdate, switchOver);
      // An installed app can stay open for days, so look for updates when it is shown again.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") registration.update().catch(() => {});
      });
    },
  });
}
