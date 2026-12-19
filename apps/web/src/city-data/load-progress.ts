// Download progress of the city files, for the loading badge. A tiny store: the loader writes,
// the badge reads. Idle when nothing is downloading.
export type LoadKind = "first" | "update";
export interface LoadProgress { kind: LoadKind | null; received: number; total: number }

export const IDLE: LoadProgress = { kind: null, received: 0, total: 0 };

/** Pure: whole percent, 0-99 while running (100 would show a moment before the badge goes). */
export function percent({ received, total }: LoadProgress): number {
  if (total <= 0) return 0;
  return Math.min(99, Math.floor((received / total) * 100));
}

/** Pure: the badge text, or null when idle. */
export function badgeText(progress: LoadProgress): string | null {
  if (!progress.kind) return null;
  const verb = progress.kind === "first" ? "Завантажую" : "Оновлюю";
  return `${verb} карту… ${percent(progress)}%`;
}

let current = IDLE;
const listeners = new Set<() => void>();

function set(next: LoadProgress): void {
  const changed = next.kind !== current.kind || percent(next) !== percent(current);
  current = next;
  // Bytes arrive in many small pieces; readers only care when the shown percent moves.
  if (changed) for (const listener of listeners) listener();
}

export const loadProgress = {
  get: (): LoadProgress => current,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  start: (kind: LoadKind, total: number) => set({ kind, received: 0, total }),
  add: (bytes: number) => current.kind && set({ ...current, received: current.received + bytes }),
  finish: () => set(IDLE),
};
