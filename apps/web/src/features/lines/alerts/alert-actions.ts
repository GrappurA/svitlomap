// Turning alerts on and off and repairing them at app start. The browser, storage and server
// are passed in, so this can be tested.
import type { AlertOffRequest, AlertRequest, PushSubscriptionData } from "@svitlomap/shared";
import type { AlertPostResult } from "../../../state/alert-api.ts";
import type { SavedLine } from "../line-model.ts";
import {
  type AlertRecords, alertLine, EXPIRY_MS, type Permission, syncStep, withoutRecord,
} from "./alert-model.ts";

export type AlertProblem =
  | Extract<AlertPostResult, { ok: false }>["problem"]
  | "permission" | "old_worker" | "no_key" | "subscribe" | "storage";

export interface AlertSteps {
  device(): string;
  permission(): Permission;
  now(): number;
  outdated(): Promise<boolean>;                // the active service worker is an old one
  key(): Promise<string | null | undefined>;   // undefined: the server was not reached
  subscribe(key: string): Promise<PushSubscriptionData | null>;  // reuses a matching one
  existing(): Promise<PushSubscriptionData | null>;
  post(request: AlertRequest): Promise<AlertPostResult>;
  off(request: AlertOffRequest): Promise<AlertPostResult>;
  lines(): SavedLine[];
  records(): AlertRecords;
  save(records: AlertRecords): boolean;        // false: will not survive a reload
}

/** A network failure or odd answer: the server may or may not have acted. */
const unclear = (problem: AlertProblem) => problem === "offline" || problem === "failed";

export async function turnOn(line: SavedLine, steps: AlertSteps): Promise<AlertProblem | null> {
  const data = alertLine(line);
  if (!data) return "bad_request";
  if (steps.permission() !== "granted") return "permission";
  if (await steps.outdated()) return "old_worker";
  const key = await steps.key();
  if (key === undefined) return "offline";
  if (key === null) return "no_key";
  const subscription = await steps.subscribe(key);
  if (!subscription) return "subscribe";

  const before = steps.records();
  // Written down first: if the app closes mid-request, the next start knows about the line.
  if (!steps.save({ ...before, [line.id]: { endpoint: null, at: steps.now() } })) {
    steps.save(before);
    return "storage";
  }
  const result = await steps.post({ device: steps.device(), subscription, line: data });
  if (result.ok) {
    const record = { endpoint: subscription.endpoint, at: steps.now() };
    steps.save({ ...steps.records(), [line.id]: record });
    return null;
  }
  // A clear refusal changed nothing on the server.
  // Only this line is put back: others may have changed while waiting.
  if (!unclear(result.problem)) {
    const previous = before[line.id];
    const rest = withoutRecord(steps.records(), line.id);
    steps.save(previous ? { ...rest, [line.id]: previous } : rest);
  }
  return result.problem;
}

/** The line counts as off only once the server says so. */
export async function turnOff(lineId: string, steps: AlertSteps): Promise<AlertProblem | null> {
  const result = await steps.off({ device: steps.device(), lineId });
  if (!result.ok) return result.problem;
  steps.save(withoutRecord(steps.records(), lineId));
  return null;
}

/** What to tell about a line's alerts without the user having asked anything. */
export type SyncNotice =
  | { kind: "turned_off" | "unconfirmed" | "expired" | "old_worker" }
  | { kind: "not_renewed"; until: number };   // ms when the server will delete it

/**
 * Keeps the server's copy of each line alive: sends it again when due or when the subscription
 * is new, and turns off what cannot work. It only touches lines that are on at that moment.
 * Returns, per line looked at, its notice, or null to clear an earlier one.
 */
export async function reconcile(steps: AlertSteps): Promise<Record<string, SyncNotice | null>> {
  const notices: Record<string, SyncNotice | null> = {};
  const ids = Object.keys(steps.records());
  if (!ids.length) return notices;

  const permission = steps.permission();
  const outdated = await steps.outdated();
  let key: string | null | undefined;
  let subscription: PushSubscriptionData | null = null;
  if (permission === "granted") {
    key = await steps.key();
    // No new subscription while an old service worker is in charge.
    subscription = key && !outdated ? await steps.subscribe(key) : await steps.existing();
  }
  const usual: SyncNotice | null = outdated ? { kind: "old_worker" } : null;

  const unsure = (id: string) => {
    const at = steps.records()[id]?.at ?? steps.now();
    steps.save({ ...steps.records(), [id]: { endpoint: null, at } });
    notices[id] = { kind: "unconfirmed" };
  };
  const drop = async (id: string) => {
    if (await turnOff(id, steps) === null) notices[id] = { kind: "turned_off" };
    else unsure(id);
  };

  for (const id of ids) {
    // Read again each time: another tab may have turned it off meanwhile.
    const record = steps.records()[id];
    if (!record) continue;
    const line = steps.lines().find((item) => item.id === id);
    const data = line ? alertLine(line) : null;
    const step = syncStep({
      record,
      now: steps.now(),
      sendable: data !== null,
      permission,
      endpoint: subscription?.endpoint ?? null,
      serverReached: key !== undefined && !(outdated && !subscription),
    });
    notices[id] = usual;
    if (step === "expired") {
      // The server has dropped it by now; asking it to is only tidying up.
      await steps.off({ device: steps.device(), lineId: id });
      steps.save(withoutRecord(steps.records(), id));
      notices[id] = { kind: "expired" };
    } else if (step === "drop") await drop(id);
    else if (step === "unsure") unsure(id);
    else if ((step === "send" || step === "renew") && data && subscription) {
      const result = await steps.post({ device: steps.device(), subscription, line: data });
      if (result.ok) {
        if (steps.records()[id]) {
          const next = { endpoint: subscription.endpoint, at: steps.now() };
          steps.save({ ...steps.records(), [id]: next });
        } else await steps.off({ device: steps.device(), lineId: id });
      } else if (step === "renew") {
        // The server still has the earlier copy, until it expires.
        notices[id] = { kind: "not_renewed", until: (record.at ?? steps.now()) + EXPIRY_MS };
        // A failed test push may be a short outage of the push service: try again later, not off.
      } else if (unclear(result.problem) || result.problem === "push_failed") unsure(id);
      else await drop(id);
    }
  }
  return notices;
}
