import { useEffect, useState, useSyncExternalStore } from "react";
import type { SavedLine } from "../line-model.ts";
import {
  disableAlert, enableAlert, getSnapshot, refreshKey, refreshWorker, subscribeAlerts,
} from "./alert-controller.ts";
import { alertBlocker, alertState } from "./alert-model.ts";
import { ALERT_TEXTS, BLOCKER_TEXTS } from "./alert-text.ts";
import { alertEnv } from "./push-browser.ts";

export function useAlerts() {
  return useSyncExternalStore(subscribeAlerts, getSnapshot);
}

export function AlertSwitch({ line }: { line: SavedLine }) {
  const { records, busy, messages, notices, key, outdated } = useAlerts();
  const [asking, setAsking] = useState(false);
  useEffect(() => { if (!key) void refreshKey(); }, [key]);
  useEffect(() => { void refreshWorker(); }, []);

  const state = alertState(records, line.id);
  const blocker = alertBlocker({
    env: alertEnv(), key, outdated,
    count: Object.keys(records).length,
  });
  // The limit does not concern a line that is already counted.
  const reason = blocker && (state === "off" || blocker !== "limit") ? BLOCKER_TEXTS[blocker] : null;
  // Not the same sentence twice.
  const message = messages[line.id] ?? notices[line.id];
  const enable = () => { setAsking(false); void enableAlert(line); };

  let body;
  if (busy.has(line.id)) {
    body = <div className="line-meta">{ALERT_TEXTS.busy}</div>;
  } else if (state !== "off") {
    body = (
      <>
        <div>{state === "on" ? ALERT_TEXTS.on : ALERT_TEXTS.unconfirmed}</div>
        {reason && <div className="line-meta">{reason}</div>}
        <div className="line-buttons">
          {state === "unconfirmed" && !reason && (
            <button onClick={enable}>{ALERT_TEXTS.retry}</button>
          )}
          <button onClick={() => void disableAlert(line.id)}>{ALERT_TEXTS.off}</button>
        </div>
      </>
    );
  } else if (asking && !reason) {
    body = (
      <>
        <div className="line-meta">{line.point ? ALERT_TEXTS.consent : ALERT_TEXTS.consentNoPoint}</div>
        <div className="line-buttons">
          <button className="primary" onClick={enable}>{ALERT_TEXTS.confirm}</button>
          <button onClick={() => setAsking(false)}>{ALERT_TEXTS.cancel}</button>
        </div>
      </>
    );
  } else {
    body = (
      <>
        <div className="line-buttons">
          <button disabled={Boolean(reason)} onClick={() => setAsking(true)}>
            {ALERT_TEXTS.switch}
          </button>
        </div>
        {reason && <div className="line-meta">{reason}</div>}
        {reason && blocker === "ios_install" && <a className="alert-guide" href="/install">{ALERT_TEXTS.installGuide}</a>}
      </>
    );
  }

  return (
    <div>
      {body}
      {!busy.has(line.id) && (
        <div className="line-meta">
          {ALERT_TEXTS.hint}{line.point ? "" : ALERT_TEXTS.noPointHint}
        </div>
      )}
      {message && message !== reason && <div role="alert">{message}</div>}
    </div>
  );
}
