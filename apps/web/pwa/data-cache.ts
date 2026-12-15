// Buildings with no subqueue are left out of the precache, so the first visit does not wait for
// them. The app asks for them right after the coloured ones; from then on they work offline.
// These objects are written into sw.js as text, so they must not use outside names.
import type { RuntimeCaching } from "workbox-build";

export const dataCaching: RuntimeCaching[] = [
  {
    // Answer from the cache at once; a newer file is there at the next start.
    urlPattern: /\/data\/buildings-unlisted\.geojson$/,
    handler: "StaleWhileRevalidate",
    options: { cacheName: "app-data", cacheableResponse: { statuses: [200] } },
  },
];
