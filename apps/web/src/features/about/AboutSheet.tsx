import { useState } from "react";
import { currentPlatform } from "../../state/platform.ts";
import { ABOUT, LOCATION_BUTTON, LOCATION_LINE, PRIVACY, SUPPORT_BUTTON, SUPPORT_LINE, supportLink } from "./about-text.ts";
import { FeedbackForm } from "./FeedbackForm.tsx";
import "./about.css";

export function AboutSheet(
  { onInstall, onLocationHelp, onClose }: { onInstall(): void; onLocationHelp(): void; onClose(): void },
) {
  const [{ installed }] = useState(currentPlatform);
  const support = supportLink();
  return (
    <>
    {/* Covers the map, so a tap outside the panel only closes it. */}
    <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
    <section className="sheet" aria-label="Про застосунок">
      <header className="sheet-header">
        <h2>Про застосунок</h2>
        <button onClick={onClose}>Закрити</button>
      </header>
      <div className="sheet-body about">
        {ABOUT.map((line) => <p key={line}>{line}</p>)}
        {!installed && <button onClick={onInstall}>Додати на головний екран</button>}
        <p>
          {LOCATION_LINE}{" "}
          <button className="link-button" onClick={onLocationHelp}>{LOCATION_BUTTON}</button>
        </p>
        {support && (
          <>
            <p>{SUPPORT_LINE}</p>
            <a className="support-link" href={support} target="_blank" rel="noopener noreferrer">
              {SUPPORT_BUTTON}
            </a>
          </>
        )}
        <h3>Відгук</h3>
        <FeedbackForm />
        <h3>Ваші дані</h3>
        <ul>{PRIVACY.map((line) => <li key={line}>{line}</li>)}</ul>
      </div>
    </section>
    </>
  );
}
