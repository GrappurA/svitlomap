import { useEffect } from "react";
import { isLocationPath } from "./open-link.ts";

/** True when the app was opened by the shared link /location. */
export function startWithLocationHelp(): boolean {
  return isLocationPath(location.pathname);
}

/** Keeps /location in the address only while the guide is open. */
export function useLocationLink(guideOpen: boolean): void {
  useEffect(() => {
    if (!guideOpen && isLocationPath(location.pathname)) history.replaceState(null, "", "/");
  }, [guideOpen]);
}
