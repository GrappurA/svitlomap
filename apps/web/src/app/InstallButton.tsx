import { useState, useSyncExternalStore } from "react";
import { appUpdate } from "../state/app-update.ts";
import { hideInstall, installHidden } from "../state/install-hint.ts";
import { installPrompt } from "../state/install-prompt.ts";
import { currentPlatform } from "../state/platform.ts";

/** Opens the install guide. Not shown in the installed app, or once it was closed. */
export function InstallButton({ onOpen }: { onOpen(): void }) {
  const [hidden, setHidden] = useState(() => currentPlatform().installed || installHidden());
  const update = useSyncExternalStore(appUpdate.subscribe, appUpdate.getState);
  const offer = useSyncExternalStore(installPrompt.subscribe, installPrompt.getState);
  // «Оновити застосунок» takes the same place and matters more.
  if (hidden || update !== "none" || offer === "installed") return null;
  return (
    <div className="install-button">
      <button onClick={onOpen}>На головний екран</button>
      <button aria-label="Більше не показувати" onClick={() => { hideInstall(); setHidden(true); }}>
        ✕
      </button>
    </div>
  );
}
