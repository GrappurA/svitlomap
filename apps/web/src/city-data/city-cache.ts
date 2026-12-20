// The app's own store of city files (Cache Storage, not the service worker's precache). Hashed
// names never change, so a saved file is used as it is. Without Cache Storage (an insecure
// context, a locked-down browser) files are only downloaded, never saved.
const CACHE = "city-data";
const OLD_CACHE = "app-data"; // the service worker's grey-buildings cache before city sets

async function open(): Promise<Cache | null> {
  try {
    return "caches" in globalThis ? await caches.open(CACHE) : null;
  } catch {
    return null;
  }
}

/** Every saved URL, oldest first. */
export async function savedUrls(): Promise<string[]> {
  const cache = await open();
  return cache ? (await cache.keys()).map((request) => request.url) : [];
}

export async function readSaved(url: string): Promise<Blob | null> {
  const cache = await open();
  const response = await cache?.match(url).catch(() => undefined);
  return response ? response.blob() : null;
}

/**
 * Downloads `url`, telling `onBytes` how many bytes arrived since the last call. Bytes are
 * counted after decoding, so they add up to the manifest's plain size.
 */
export async function download(
  url: string, onBytes: (bytes: number) => void, signal?: AbortSignal,
): Promise<Blob> {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
  const reader = response.body.getReader();
  const parts: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    onBytes(value.byteLength);
  }
  return new Blob(parts as BlobPart[], { type: response.headers.get("content-type") ?? "" });
}

/** Saves a downloaded file. A full disk only costs the offline copy: false then. */
export async function save(url: string, blob: Blob): Promise<boolean> {
  const cache = await open();
  if (!cache) return false;
  const headers = { "content-type": blob.type || "application/json" };
  return cache.put(url, new Response(blob, { headers })).then(() => true, () => false);
}

export async function removeSaved(urls: string[]): Promise<void> {
  const cache = await open();
  if (cache) await Promise.all(urls.map((url) => cache.delete(url).catch(() => false)));
}

/** The service worker kept grey buildings in a cache of its own before; nothing reads it now. */
export function dropOldCache(): void {
  if ("caches" in globalThis) caches.delete(OLD_CACHE).catch(() => {});
}
