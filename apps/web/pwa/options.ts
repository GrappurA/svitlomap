// The installable app: manifest, and what the service worker keeps for offline use.
import type { VitePWAOptions } from "vite-plugin-pwa";
import { basemapCaching } from "./basemap-cache.ts";
import { dataCaching } from "./data-cache.ts";

export const pwaOptions: Partial<VitePWAOptions> = {
  // A new version waits until the app is closed, so it never reloads over what someone is doing.
  registerType: "prompt",
  includeManifestIcons: false, // the icons are already matched by globPatterns
  manifest: {
    id: "/",
    name: "SvitloMap",
    short_name: "SvitloMap",
    description: "Де у Львові та селі Оброшине є світло і де зарядитись",
    lang: "uk",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#232f63",
    background_color: "#232f63",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  },
  workbox: {
    clientsClaim: true, // the first visit is controlled at once, so the basemap gets cached
    // Every entry gets a revision (or a hashed name), so a new build or import replaces it.
    // /api/* is never cached or served by the service worker (no route matches it, and it is
    // kept out of the navigation fallback): the app keeps the last schedule and reports itself.
    globPatterns: [
      "**/*.{html,js,mjs,css,svg,png,woff2}",
      "data/{buildings.geojson,places.json,streets.json,zones.geojson}",
    ],
    globIgnores: ["share.png"], // only for link previews; the app never shows it
    // buildings.geojson is about 6 MB.
    maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
    navigateFallback: "index.html",
    navigateFallbackDenylist: [/^\/api\//, /^\/__scheduled/, /^\/data\//],
    runtimeCaching: [...dataCaching, ...basemapCaching],
  },
};
