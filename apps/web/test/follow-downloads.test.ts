import { expect, it } from "vitest";
import { followDownloads } from "../src/app/follow-downloads.ts";
import { createAppUpdate } from "../src/state/app-update.ts";

class Worker extends EventTarget {
  state = "installing";
  become(state: string) { this.state = state; this.dispatchEvent(new Event("statechange")); }
}
class Registration extends EventTarget {
  active: Worker | null = new Worker();
  installing: Worker | null = null;
  find() { this.installing = new Worker(); this.dispatchEvent(new Event("updatefound")); return this.installing; }
}
function start(registration = new Registration()) {
  const update = createAppUpdate();
  followDownloads(registration as unknown as ServiceWorkerRegistration, update, () => {});
  return { registration, update };
}

it("shows a download, then the button", () => {
  const { registration, update } = start();
  expect(update.getState()).toBe("none");
  const worker = registration.find();
  expect(update.getState()).toBe("downloading");
  worker.become("installed");
  expect(update.getState()).toBe("ready");
});

it("stops when the download fails, and shows the next try", () => {
  const { registration, update } = start();
  registration.find().become("redundant");
  expect(update.getState()).toBe("none");
  const next = registration.find();
  expect(update.getState()).toBe("downloading");
  next.become("installed"); // the plugin no longer listens after the first one
  expect(update.getState()).toBe("ready");
});

it("sees a download that began before the app listened", () => {
  const registration = new Registration();
  registration.installing = new Worker();
  expect(start(registration).update.getState()).toBe("downloading");
});

it("is silent on the first install", () => {
  const registration = new Registration();
  registration.active = null;
  registration.installing = new Worker();
  const { update } = start(registration);
  registration.find();
  expect(update.getState()).toBe("none");
});

it("keeps the button when a newer version downloads or fails behind a waiting one", () => {
  const { registration, update } = start();
  update.ready(() => {});
  registration.find().become("redundant");
  expect(update.getState()).toBe("ready");
});
