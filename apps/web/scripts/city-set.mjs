// One city's data set: every file under a hashed name plus its Brotli copy, and a manifest that
// names them. The app reads the manifest first (src/city-data/), the Worker serves the files.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { brotliMax } from "./brotli-copy.mjs";
import { contentHash } from "./content-hash.mjs";

/** Pure: the manifest entry for one file. `packed` is the Brotli copy's size. */
export function fileEntry(key, ext, bytes, packed) {
  return { name: `${key}.${contentHash(bytes)}.${ext}`, size: bytes.length, packed };
}

/**
 * Replaces `<dataDir>/<city>/` with the given files. `files`: [key, ext, bytes] in load order.
 * Returns the manifest.
 */
export function writeCitySet(dataDir, city, files) {
  const dir = join(dataDir, city);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const manifest = { city, files: {} };
  for (const [key, ext, bytes] of files) {
    const packed = brotliMax(bytes);
    const entry = fileEntry(key, ext, bytes, packed.length);
    writeFileSync(join(dir, entry.name), bytes);
    writeFileSync(join(dir, `${entry.name}.br`), packed);
    manifest.files[key] = entry;
  }
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
  return manifest;
}
