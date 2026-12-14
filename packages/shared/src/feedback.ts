// The contract and limits of the in-app feedback form (docs/phase-5-plan.md).
const DAY = 24 * 60 * 60 * 1000;

export const FEEDBACK_LIMITS = {
  textMax: 1000,
  contactMax: 100,
  devicePerDay: 5,
  ipPerDay: 20,
  windowMs: DAY,        // the span of both caps
  keepMs: 90 * DAY,     // the cron deletes older messages
  maxBodyBytes: 8192,   // 1000 Cyrillic characters are about 2 KB
} as const;

export interface FeedbackRequest { device: string; text: string; contact: string | null }

// Control and invisible direction characters: a message is later printed in a terminal.
const UNSAFE = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g;

/** Trimmed text with its line breaks; null when empty or too long. */
export function cleanFeedbackText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\r\n?/g, "\n").replace(UNSAFE, " ")
    .replace(/\n{3,}/g, "\n\n").trim();
  return text && [...text].length <= FEEDBACK_LIMITS.textMax ? text : null;
}

/** One line, or null when none was given; undefined when it is not acceptable. */
export function cleanContact(value: unknown): string | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return undefined;
  const contact = value.replace(UNSAFE, " ").replace(/\s+/g, " ").trim();
  if ([...contact].length > FEEDBACK_LIMITS.contactMax) return undefined;
  return contact || null;
}
