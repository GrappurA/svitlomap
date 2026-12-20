// Runtime caching for the background map: only what was actually requested, never prefetched.
// These objects are written into sw.js as text, so the functions must not use outside names.
import type { RuntimeCaching } from "workbox-build";

const DAY = 24 * 60 * 60;
const ONLY_OK = { statuses: [200] };
const ANY_VARY = { ignoreVary: true };

export const basemapCaching: RuntimeCaching[] = [
  {
    // The land between the cities (src/features/map/flight-picture.ts), once it was asked for.
    urlPattern: /\/assets\/flight-picture-[^/]+\.webp$/,
    handler: "CacheFirst",
    options: {
      cacheName: "flight-picture",
      expiration: { maxEntries: 1 },
      cacheableResponse: ONLY_OK,
    },
  },
  {
    // Style and TileJSON: answer from the cache at once, refresh in the background.
    urlPattern: /^https:\/\/tiles\.openfreemap\.org\/(styles\/[^?]+|planet)$/,
    handler: "StaleWhileRevalidate",
    options: {
      cacheName: "basemap-style",
      expiration: { maxEntries: 4 },
      cacheableResponse: ONLY_OK,
      matchOptions: ANY_VARY,
    },
  },
  {
    urlPattern: /^https:\/\/tiles\.openfreemap\.org\/(planet\/[^/]+|natural_earth\/[^/]+)\/\d+\/\d+\/\d+\.(pbf|png)$/,
    handler: "CacheFirst",
    options: {
      cacheName: "basemap-tiles",
      // A central z14 tile is up to 450 KB, most are under 50 KB: about 40 MB at the very most.
      expiration: { maxEntries: 250, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true },
      cacheableResponse: ONLY_OK,
      matchOptions: ANY_VARY,
      plugins: [{
        // Tile URLs carry the planet version. Without it in the cache key, an area seen before
        // still draws offline after the TileJSON has moved to a newer version.
        cacheKeyWillBeUsed: async ({ request }) =>
          request.url.replace(/\/planet\/[^/]+\/(\d+\/)/, "/planet/_/$1"),
      }],
    },
  },
  {
    urlPattern: /^https:\/\/tiles\.openfreemap\.org\/(fonts|sprites)\//,
    handler: "CacheFirst",
    options: {
      cacheName: "basemap-assets",
      expiration: { maxEntries: 40, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true },
      cacheableResponse: ONLY_OK,
      matchOptions: ANY_VARY,
    },
  },
];
