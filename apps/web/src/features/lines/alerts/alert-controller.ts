// One place that runs alert changes, one at a time, and tells the cards about them. It lives
// outside the panel, so closing the panel does not lose a request in progress.
import { fetchPushKey, postAlert, postAlertOff } from "../../../state/alert-api.ts";
import { deviceId } from "../../../state/device-id.ts";
import { getLines, removeSavedLine, setSavedPoint } from "../line-store.ts";
import type { SavedLine } from "../line-model.ts";
import { type AlertSteps, reconcile, type SyncNotice, turnOff, turnOn } from "./alert-actions.ts";
import { type AlertRecords, alertState, dueNow } from "./alert-model.ts";
import { readRecords, writeRecords } from "./alert-storage.ts";
import { ALERT_TEXTS, noticeText, offFailedText, PROBLEM_TEXTS } from "./alert-text.ts";
import {
  askPermission, existingSubscription, permission, subscribe, workerOutdated,
} from "./push-browser.ts";

export interface AlertSnapshot {
  records: AlertRecords;
  busy: ReadonlySet<string>;
  messages: Readonly<Record<string, string>>;   // answers to what the user did
  notices: Readonly<Record<string, string>>;    // from the background re-send
  key: string | null | undefined;
  outdated: boolean;
}

let snapshot: AlertSnapshot | null = null;
let busy = new Set<string>();
let messages: Record<string, string> = {};
let notices: Record<string, string> = {};
let key: string | null | undefined;
let outdated = false;
const listeners = new Set<() => void>();

export function getSnapshot(): AlertSnapshot {
  snapshot ??= { records: readRecords(), busy, messages, notices, key, outdated };
  return snapshot;
}

function changed(): void {
  snapshot = null;
  for (const listener of listeners) listener();
}

export function subscribeAlerts(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function refreshKey(): Promise<string | null | undefined> {
  const next = await fetchPushKey();
  if (next !== undefined && next !== key) {
    key = next;
    changed();
  }
  return next;
}

export async function refreshWorker(): Promise<boolean> {
  const next = await workerOutdated();
  if (next !== outdated) {
    outdated = next;
    changed();
  }
  return next;
}

const steps: AlertSteps = {
  device: deviceId,
  permission,
  now: Date.now,
  outdated: refreshWorker,
  key: refreshKey,
  subscribe,
  existing: existingSubscription,
  post: postAlert,
  off: postAlertOff,
  lines: getLines,
  records: readRecords,
  save(records) {
    const kept = writeRecords(records);
    changed();
    return kept;
  },
};

let queue: Promise<unknown> = Promise.resolve();

function inTurn(task: () => Promise<void>): Promise<void> {
  const run = queue.then(task).catch(() => {});
  queue = run;
  return run;
}

function say(id: string, text: string | null): void {
  messages = { ...messages };
  if (text === null) delete messages[id];
  else messages[id] = text;
  changed();
}

function note(id: string, notice: SyncNotice | null): void {
  notices = { ...notices };
  if (notice === null) delete notices[id];
  else notices[id] = noticeText(notice);
  changed();
}

function forLine(id: string, task: () => Promise<void>): Promise<void> {
  busy = new Set(busy).add(id);
  say(id, null);
  note(id, null);
  return inTurn(async () => {
    try {
      await task();
    } catch {
      say(id, PROBLEM_TEXTS.failed);
    } finally {
      busy = new Set(busy);
      busy.delete(id);
      changed();
    }
  });
}

/** Call straight from a tap: the permission question needs it. */
export function enableAlert(line: SavedLine): Promise<void> {
  const asked = askPermission();
  return forLine(line.id, async () => {
    await asked;
    const problem = await turnOn(line, steps);
    if (problem) say(line.id, PROBLEM_TEXTS[problem]);
    // A new subscription replaces the old one, so other lines have to be sent again.
    else await runSync();
  });
}

export function disableAlert(id: string): Promise<void> {
  return forLine(id, async () => {
    const problem = await turnOff(id, steps);
    if (problem) say(id, offFailedText(problem));
  });
}

/** Removes the line, turning its alerts off first; on failure the line stays. */
export function removeWithAlert(id: string): Promise<void> {
  if (alertState(readRecords(), id) === "off" && !busy.has(id)) {
    removeSavedLine(id);
    return Promise.resolve();
  }
  return forLine(id, async () => {
    const problem = alertState(readRecords(), id) === "off" ? null : await turnOff(id, steps);
    if (problem) say(id, `${ALERT_TEXTS.removeFailed} ${PROBLEM_TEXTS[problem]}`);
    else removeSavedLine(id);
  });
}

/** Saves the house marked on the map; a line with alerts on is sent again at once, so the server
 *  learns its position. */
export function setPointWithAlert(id: string, point: { lat: number; lon: number }): void {
  setSavedPoint(id, point);
  if (alertState(readRecords(), id) === "off" && !busy.has(id)) return;
  void forLine(id, async () => {
    const records = readRecords();
    const record = records[id];
    if (!record) return;
    steps.save({ ...records, [id]: dueNow(record, Date.now()) });
    await runSync();
  });
}

async function runSync(): Promise<void> {
  const found = await reconcile(steps);
  for (const [id, notice] of Object.entries(found)) note(id, notice);
}

/** At app start, and again when the app is shown or the connection returns. */
export function startAlerts(): void {
  void inTurn(runSync);
  window.addEventListener("online", () => { changed(); void inTurn(runSync); });
  window.addEventListener("offline", changed);
  window.addEventListener("storage", changed); // another tab
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    changed(); // the permission may have been changed in the settings meanwhile
    void refreshWorker();
    void inTurn(runSync);
  });
}
