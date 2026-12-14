// The two report buttons with what happened after a tap. Used by the popups and line cards.
import type { ReportValue } from "@svitlomap/shared";
import { useState } from "react";
import type { SendOutcome } from "./contracts.ts";
import { outcomeMessage } from "./report-text.ts";
import "./report-buttons.css";

type Sending = { busy: boolean; sent: boolean; text: string | null };

export function ReportButtons(props: {
  question: string;
  onText: string;
  offText: string;
  stacked?: boolean;          // long labels go under one another
  notFound?: string;          // said instead of the usual «not_found» text
  onSend(value: ReportValue): Promise<SendOutcome>;
}) {
  const [sending, setSending] = useState<Sending>({ busy: false, sent: false, text: null });

  const report = async (value: ReportValue) => {
    setSending({ busy: true, sent: false, text: null });
    const outcome = await props.onSend(value);
    setSending({ busy: false, sent: outcome.ok, text: outcomeMessage(outcome, props.notFound) });
  };

  return (
    <div className="report">
      <div className="report-ask">{props.question}</div>
      <div className={props.stacked ? "report-buttons stacked" : "report-buttons"}>
        <button disabled={sending.busy} onClick={() => void report("on")}>{props.onText}</button>
        <button disabled={sending.busy} onClick={() => void report("off")}>{props.offText}</button>
      </div>
      {sending.busy && <div className="report-message" role="status">Надсилаємо…</div>}
      {sending.text && (
        <div
          className={`report-message${sending.sent ? "" : " problem"}`}
          role={sending.sent ? "status" : "alert"}
        >
          {sending.text}
        </div>
      )}
    </div>
  );
}
