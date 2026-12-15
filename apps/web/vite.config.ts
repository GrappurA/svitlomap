import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { pwaOptions } from "./pwa/options.ts";

// The push handler's content hash is in its address, so a changed handler changes sw.js and
// is never taken from the HTTP cache.
const pushHandler = readFileSync(new URL("./public/push-handler.js", import.meta.url));
const pushVersion = createHash("sha256").update(pushHandler).digest("hex").slice(0, 10);

export default defineConfig({
  plugins: [react(), VitePWA({
    ...pwaOptions,
    workbox: { ...pwaOptions.workbox, importScripts: [`/push-handler.js?v=${pushVersion}`] },
  })],
  // MapLibre is most of the code and rarely changes: in its own file an app update skips it.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: "maplibre", test: /node_modules[\\/]maplibre-gl[\\/]/ }] },
      },
    },
  },
  server: { proxy: { "/api": "http://localhost:8787" } },
});
