// Pure: a short content hash for file names. A changed file gets a new name, so a saved copy
// of a hashed name never needs checking again.
import { createHash } from "node:crypto";

export function contentHash(bytes) {
  return createHash("sha256").update(bytes).digest("hex").slice(0, 10);
}
