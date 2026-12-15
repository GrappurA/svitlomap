import { useState, useSyncExternalStore } from "react";
import { installPrompt } from "../../state/install-prompt.ts";
import { currentPlatform } from "../../state/platform.ts";
import { CopyLink } from "./CopyLink.tsx";
import { GUIDES, type GuideOs, INSTALL_TEXTS } from "./install-text.ts";
import { InstallSteps } from "./InstallSteps.tsx";
import "./install.css";

const SYSTEMS: GuideOs[] = ["ios", "android"];

/** How to put the app on the home screen of this phone. */
export function InstallSheet({ onClose }: { onClose(): void }) {
  const [platform] = useState(currentPlatform);
  const [os, setOs] = useState<GuideOs | null>(platform.os === "other" ? null : platform.os);
  const offer = useSyncExternalStore(installPrompt.subscribe, installPrompt.getState);
  const thisPhone = os !== null && os === platform.os;

  let guide;
  if (os === null) {
    guide = <><p>{INSTALL_TEXTS.computer}</p><CopyLink /></>;
  } else if (thisPhone && platform.inApp) {
    guide = <><p>{INSTALL_TEXTS.inApp[os]}</p><CopyLink /></>;
  } else if (thisPhone && offer === "installed") {
    guide = <p role="status">{INSTALL_TEXTS.installed}</p>;
  } else if (thisPhone && offer !== "none") {
    const asking = offer === "asking";
    guide = (
      <button className="primary install-now" disabled={asking}
        onClick={() => void installPrompt.install()}>
        {asking ? INSTALL_TEXTS.asking : INSTALL_TEXTS.install}
      </button>
    );
  } else {
    guide = <InstallSteps os={os} />;
  }

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <section className="sheet" aria-label={INSTALL_TEXTS.title}>
        <header className="sheet-header">
          <h2>{INSTALL_TEXTS.title}</h2>
          <button onClick={onClose}>Закрити</button>
        </header>
        <div className="sheet-body install">
          <p>{INSTALL_TEXTS.why}</p>
          <div className="install-systems" role="group" aria-label="Ваш телефон">
            {SYSTEMS.map((each) => (
              <button key={each} aria-pressed={each === os} onClick={() => setOs(each)}>
                {GUIDES[each].name}
              </button>
            ))}
          </div>
          {guide}
        </div>
      </section>
    </>
  );
}
