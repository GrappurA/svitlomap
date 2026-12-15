// Pure: the email that carries one message from the app's form to the owner.
import { type FeedbackRequest, KYIV_ZONE } from "@svitlomap/shared";

export const SENDER = { email: "reviews@svitlomap.online", name: "SvitloMap" };

// Deliberately strict: a wrong Reply-To could get the whole email refused.
const ADDRESS =
  /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

/** The contact when it is exactly one email address, so "Reply" reaches the person. */
export function replyAddress(contact: string | null): string | undefined {
  return contact && ADDRESS.test(contact) ? contact : undefined;
}

function kyivTime(now: Date): string {
  return new Intl.DateTimeFormat("uk-UA", {
    timeZone: KYIV_ZONE, dateStyle: "short", timeStyle: "short",
  }).format(now);
}

export function feedbackEmail(
  { text, contact }: Pick<FeedbackRequest, "text" | "contact">, to: string, now: Date,
) {
  const replyTo = replyAddress(contact);
  return {
    to,
    from: SENDER,
    subject: "SvitloMap: новий відгук",
    text: `${text}\n\n---\nКонтакт: ${contact ?? "не вказано"}\nЧас: ${kyivTime(now)} (Київ)\n`,
    ...(replyTo && { replyTo }),
  };
}
