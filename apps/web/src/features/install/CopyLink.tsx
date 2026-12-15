import { useState } from "react";
import { INSTALL_TEXTS } from "./install-text.ts";

/** The address of this guide, to open in another browser or on a phone. */
export function CopyLink() {
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}/install`;
  // Some built-in browsers refuse to copy; the address can still be selected by hand.
  const copy = () => {
    navigator.clipboard?.writeText(link).then(() => setCopied(true), () => setCopied(false));
  };
  return (
    <div className="install-link">
      <span className="install-address">{link}</span>
      <button className="primary" onClick={copy}>
        {copied ? INSTALL_TEXTS.copied : INSTALL_TEXTS.copy}
      </button>
    </div>
  );
}
