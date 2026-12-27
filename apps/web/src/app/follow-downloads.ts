// Tells the update store when the browser downloads a new version, and how that ended. The plugin
// (register-sw.ts, onNeedRefresh) reports a good end too, but not after an earlier failed download.
interface Downloads { downloading(): void; downloadFailed(): void; ready(switchOver: () => void): void }
type Registration = Pick<ServiceWorkerRegistration, "active" | "installing" | "addEventListener">;

export function followDownloads(registration: Registration, update: Downloads, switchOver: () => void): void {
  const follow = () => {
    const worker = registration.installing;
    if (!worker || !registration.active) return; // no active one: the first install, not an update
    update.downloading();
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed") update.ready(switchOver);
      // «activated»: it took over without waiting, so no button will come.
      if (worker.state === "redundant" || worker.state === "activated") update.downloadFailed();
    });
  };
  registration.addEventListener("updatefound", follow);
  follow(); // a download that began before the app listened
}
