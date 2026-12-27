// One quiet button for free seats at a place: «немає місць», or «вже є місце» while it is full.
import type { ReportValue } from "@svitlomap/shared";
import { useState } from "react";
import { hasVoted, markVoted } from "../state/voted-store.ts";
import type { SendOutcome } from "./contracts.ts";
import { outcomeMessage } from "./report-text.ts";
import "./report-buttons.css";
import "./crowd.css";

type Sending = { busy: boolean; sent: boolean; text: string | null };

export function CrowdButton(props: {
  spot: string;              // its own vote key: a socket report must not hide this button
  full: boolean;
  onSend(value: ReportValue): Promise<SendOutcome>;
}) {
  const [sending, setSending] = useState<Sending>({ busy: false, sent: false, text: null });

  const report = async () => {
    setSending({ busy: true, sent: false, text: null });
    const outcome = await props.onSend(props.full ? "on" : "off");
    if (outcome.ok || outcome.problem === "rate_limited") markVoted(props.spot);
    setSending({ busy: false, sent: outcome.ok, text: outcomeMessage(outcome) });
  };

  const voted = !sending.busy && hasVoted(props.spot);
  if (voted && !sending.text) return null;

  return (
    <div className="crowd">
      {!voted && (
        <button className="crowd-button" disabled={sending.busy} onClick={() => void report()}>
          {props.full ? "вже є місце" : "немає місць"}
        </button>
      )}
      {sending.busy && <div className="report-message" role="status">Надсилаємо…</div>}
      {sending.text && (
        <div
          className={`report-message ${sending.sent ? "sent" : "problem"}`}
          role={sending.sent ? "status" : "alert"}
        >
          {sending.text}
        </div>
      )}
    </div>
  );
}
