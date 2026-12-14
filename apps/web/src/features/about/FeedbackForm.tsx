import { cleanContact, cleanFeedbackText, FEEDBACK_LIMITS } from "@svitlomap/shared";
import { type FormEvent, useState } from "react";
import { sendFeedback } from "../../state/feedback-api.ts";
import { problemText, SENT } from "./about-text.ts";

export function FeedbackForm() {
  const [text, setText] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const message = cleanFeedbackText(text);
    if (!message || busy) return;
    setBusy(true);
    setProblem(null);
    const outcome = await sendFeedback({ text: message, contact: cleanContact(contact) ?? null });
    setBusy(false);
    if (!outcome.ok) return setProblem(problemText(outcome.problem));
    setText("");
    setSent(true);
  };

  return (
    <form className="feedback" onSubmit={submit}>
      <textarea
        aria-label="Відгук" placeholder="Що не так або чого бракує?" rows={4} required
        maxLength={FEEDBACK_LIMITS.textMax} value={text}
        onChange={(event) => { setText(event.target.value); setSent(false); setProblem(null); }}
      />
      <input
        aria-label="Контакт для відповіді" placeholder="Контакт (не обов’язково)"
        maxLength={FEEDBACK_LIMITS.contactMax} value={contact} autoComplete="off"
        onChange={(event) => setContact(event.target.value)}
      />
      <button className="primary" disabled={busy || !text.trim()}>
        {busy ? "Надсилаємо…" : "Надіслати відгук"}
      </button>
      {sent && <p role="status">{SENT}</p>}
      {problem && <p className="feedback-problem" role="alert">{problem}</p>}
    </form>
  );
}
