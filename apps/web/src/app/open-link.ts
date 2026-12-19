// Which day «Мої місця» opens on: from the address (`?lines=today|tomorrow`, set by a tapped
// notification) or from a message the service worker posts to an app that is already open.
export type LinesDay = "today" | "tomorrow";

export const OPEN_LINES_MESSAGE = "svitlomap-open-lines";

const asDay = (value: unknown): LinesDay | null =>
  value === "today" || value === "tomorrow" ? value : null;

/** The shared link to the install guide. */
export const isInstallPath = (path: string): boolean => /^\/install\/?$/.test(path);

/** The shared link to the location guide. */
export const isLocationPath = (path: string): boolean => /^\/location\/?$/.test(path);

export function linesDayFromSearch(search: string): LinesDay | null {
  return asDay(new URLSearchParams(search).get("lines"));
}

export function linesDayFromMessage(data: unknown): LinesDay | null {
  const { type, day } = (data ?? {}) as Record<string, unknown>;
  return type === OPEN_LINES_MESSAGE ? asDay(day) : null;
}
