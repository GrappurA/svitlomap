import { useEffect } from "react";
import { currentPlatform } from "../state/platform.ts";
import { isInstallPath } from "./open-link.ts";

/** True when the app was opened by the shared link /install and is not installed yet. */
export function startWithInstall(): boolean {
  return isInstallPath(location.pathname) && !currentPlatform().installed;
}

/** Keeps /install in the address only while the guide is open, so it can be opened elsewhere. */
export function useInstallLink(guideOpen: boolean): void {
  useEffect(() => {
    if (!guideOpen && isInstallPath(location.pathname)) history.replaceState(null, "", "/");
  }, [guideOpen]);
}
