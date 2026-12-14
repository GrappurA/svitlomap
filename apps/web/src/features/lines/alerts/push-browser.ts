// The browser side of alerts: support, permission and the push subscription.
import type { PushSubscriptionData } from "@svitlomap/shared";
import { type AlertEnv, isOutdated, keyBytes, type Permission, sameKey } from "./alert-model.ts";

const READY_WAIT_MS = 15_000;

function supported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window &&
    "caches" in window;
}

function iosBrowser(): boolean {
  // An iPad says it is a Mac, but a Mac has no touch screen.
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  const installed = (navigator as { standalone?: boolean }).standalone === true ||
    matchMedia("(display-mode: standalone)").matches;
  return ios && !installed;
}

export function permission(): Permission {
  return "Notification" in window ? Notification.permission : "default";
}

export function alertEnv(): AlertEnv {
  return {
    secure: window.isSecureContext,
    iosBrowser: iosBrowser(),
    supported: supported(),
    permission: permission(),
    online: navigator.onLine,
  };
}

/** Must be called straight from a tap. */
export async function askPermission(): Promise<void> {
  try {
    if (Notification.permission === "default") await Notification.requestPermission();
  } catch {
    // The permission then stays as it was, and that is what gets reported.
  }
}

export async function workerOutdated(): Promise<boolean> {
  try {
    const held = await navigator.serviceWorker?.getRegistration();
    return held ? isOutdated(held) : false;
  } catch {
    return false;
  }
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!supported() || !(await navigator.serviceWorker.getRegistration())) return null;
  // `ready` never settles if the install fails.
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((done) => setTimeout(() => done(null), READY_WAIT_MS)),
  ]);
}

function toData(subscription: PushSubscription): PushSubscriptionData | null {
  const { endpoint, keys } = subscription.toJSON();
  const p256dh = keys?.["p256dh"];
  const auth = keys?.["auth"];
  return endpoint && p256dh && auth ? { endpoint, p256dh, auth } : null;
}

export async function existingSubscription(): Promise<PushSubscriptionData | null> {
  try {
    const held = await (await registration())?.pushManager.getSubscription();
    return held ? toData(held) : null;
  } catch {
    return null;
  }
}

/** The subscription for the server's key, made if there is none; null if the browser refuses. */
export async function subscribe(key: string): Promise<PushSubscriptionData | null> {
  try {
    const manager = (await registration())?.pushManager;
    if (!manager) return null;
    const wanted = keyBytes(key);
    let held = await manager.getSubscription();
    if (held && !sameKey(held.options.applicationServerKey, wanted)) {
      await held.unsubscribe(); // the server's key changed
      held = null;
    }
    held ??= await manager.subscribe({ userVisibleOnly: true, applicationServerKey: wanted });
    return toData(held);
  } catch {
    return null;
  }
}
