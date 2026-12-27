// The two report buttons with what happened after a tap. Used by the popups and line cards.
import type { ReportValue } from "@svitlomap/shared";
import { useState } from "react";
import { hasVoted, markVoted } from "../state/voted-store.ts";
import type { SendOutcome } from "./contracts.ts";
import { outcomeMessage } from "./report-text.ts";
import "./report-buttons.css";

type Sending = { busy: boolean; sent: boolean; text: string | null };

export function ReportButtons(props: {
  spot: string;               // what is voted on; the buttons hide for a while after a vote
  question: string;
  onText: string;
  offText: string;
  zone?: boolean;             // a grey line above, when a popup asks several questions
  notFound?: string;          // said instead of the usual «not_found» text
  onSend(value: ReportValue): Promise<SendOutcome>;
}) {
  const [sending, setSending] = useState<Sending>({ busy: false, sent: false, text: null });

  const report = async (value: ReportValue) => {
    setSending({ busy: true, sent: false, text: null });
    const outcome = await props.onSend(value);
    // A refusal for the limit means the buttons cannot be used either.
    if (outcome.ok || outcome.problem === "rate_limited") markVoted(props.spot);
    setSending({ busy: false, sent: outcome.ok, text: outcomeMessage(outcome, props.notFound) });
  };

  const voted = !sending.busy && hasVoted(props.spot);
  if (voted && !sending.text) return null;

  return (
    <div className={props.zone ? "report zone" : "report"} role="group" aria-label={props.question}>
      {!voted && (
        <>
          <div className="report-ask">{props.question}</div>
          <div className="report-buttons">
            <button className="report-on" disabled={sending.busy} onClick={() => void report("on")}>
              {props.onText}
            </button>
            <button className="report-off" disabled={sending.busy} onClick={() => void report("off")}>
              {props.offText}
            </button>
          </div>
        </>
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
