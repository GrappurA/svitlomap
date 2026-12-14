// Pure check of a push endpoint: the server only ever fetches known push services.

export const MAX_ENDPOINT_CHARS = 1000;

const EXACT_HOSTS = ["fcm.googleapis.com", "updates.push.services.mozilla.com"];
const HOST_SUFFIXES = [".push.apple.com", ".notify.windows.com"];

const knownHost = (host: string) =>
  EXACT_HOSTS.includes(host) || HOST_SUFFIXES.some((suffix) =>
    host.endsWith(suffix) && host.length > suffix.length && /^[a-z0-9.-]+$/.test(host));

/** The normalised URL to send to, or null for anything but https to a known push service. */
export function pushEndpoint(value: unknown): string | null {
  if (typeof value !== "string" || value.length > MAX_ENDPOINT_CHARS) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const plain = url.protocol === "https:" && url.port === "" && !url.username && !url.password &&
    !url.hash;
  return plain && knownHost(url.hostname) ? url.href : null;
}
