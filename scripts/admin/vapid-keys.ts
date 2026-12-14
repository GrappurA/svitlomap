// Writes web push keys into apps/worker/.dev.vars (gitignored). Keys already there are kept.
// Prints names only: the private key must not end up in a terminal log.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { newVapidKeys } from "../../apps/worker/src/push/keys.ts";
import { mergeVapidVars } from "./vapid-vars.ts";

const FILE = fileURLToPath(new URL("../../apps/worker/.dev.vars", import.meta.url));

const text = existsSync(FILE) ? readFileSync(FILE, "utf8") : "";
const merged = mergeVapidVars(text, await newVapidKeys());
if (!merged.ok) {
  console.error(`Not changed: ${merged.reason} in apps/worker/.dev.vars. Fix it by hand.`);
  process.exitCode = 1;
} else if (!merged.added.length) {
  console.log("apps/worker/.dev.vars already has all push keys; nothing changed.");
} else {
  writeFileSync(FILE, merged.text, { encoding: "utf8", mode: 0o600 });
  console.log(`Added to apps/worker/.dev.vars: ${merged.added.join(", ")}.`);
}
