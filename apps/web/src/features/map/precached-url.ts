// On the first visit the service worker downloads the whole app, buildings file included.
// Waiting for it, then reading the file from its cache, downloads those 15 MB once, not twice.
const WAIT_MS = 60_000;

/** Resolves when the service worker controls the page: true if that had to be waited for. */
async function waitedForWorker(): Promise<boolean> {
  // No service worker in development or in an insecure context: nothing to wait for.
  if (import.meta.env.DEV || !("serviceWorker" in navigator)) return false;
  const { serviceWorker } = navigator;
  if (serviceWorker.controller) return false;
  // Installed already, but this load bypassed it (a forced reload).
  if ((await serviceWorker.getRegistration())?.active) return false;
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      serviceWorker.removeEventListener("controllerchange", done);
      resolve(Boolean(serviceWorker.controller));
    };
    const timer = setTimeout(done, WAIT_MS);
    serviceWorker.addEventListener("controllerchange", done);
  });
}

/** The address MapLibre should load `url` from. */
export async function precachedUrl(url: string): Promise<string> {
  try {
    if (!(await waitedForWorker())) return url;
    // MapLibre's own worker was made before the takeover and would go to the network, so the
    // page reads the cached file and hands it over.
    const response = await fetch(url);
    return response.ok ? URL.createObjectURL(await response.blob()) : url;
  } catch {
    return url;
  }
}
