import { useState } from "react";
import { currentPlatform } from "../../state/platform.ts";
import { HELP_GUIDES, HELP_TEXTS, type HelpOs } from "./location-help-text.ts";
import "./location-help.css";

const SYSTEMS: HelpOs[] = ["ios", "android"];

/** How to let the app use the location without the phone asking every time. */
export function LocationHelpSheet({ onClose }: { onClose(): void }) {
  const [os, setOs] = useState<HelpOs>(() => (currentPlatform().os === "android" ? "android" : "ios"));
  const { steps, after } = HELP_GUIDES[os];

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <section className="sheet" aria-label={HELP_TEXTS.title}>
        <header className="sheet-header">
          <h2>{HELP_TEXTS.title}</h2>
          <button onClick={onClose}>Закрити</button>
        </header>
        <div className="sheet-body location-help">
          <p>{HELP_TEXTS.why}</p>
          <div className="location-help-systems" role="group" aria-label="Ваш телефон">
            {SYSTEMS.map((each) => (
              <button key={each} aria-pressed={each === os} onClick={() => setOs(each)}>
                {HELP_GUIDES[each].name}
              </button>
            ))}
          </div>
          {/* The text says everything, so the pictures have no alt text. */}
          <ol className="location-help-steps">
            {steps.map(({ text, picture, height }) => (
              <li key={text}>
                {text}
                {picture && <img src={picture} width={640} height={height} alt="" />}
              </li>
            ))}
          </ol>
          <p className="location-help-after">{after}</p>
        </div>
      </section>
    </>
  );
}
