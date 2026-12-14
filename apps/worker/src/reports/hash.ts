// One-way hashes, so stored rows never hold a device ID or an IP.

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Device IDs are random UUIDs, so an unsalted hash cannot be reversed by guessing. */
export const hashDevice = (device: string) => sha256Hex(`device:${device}`);

/**
 * What an address is limited as. One IPv6 subscriber holds a whole /64, so only those four groups
 * count; an IPv4 address, also in its mapped form, counts whole.
 */
export function ipNetwork(ip: string): string {
  if (!ip.includes(":")) return ip;
  if (ip.includes(".")) return ip.slice(ip.lastIndexOf(":") + 1);
  const [head, tail] = ip.toLowerCase().split("::");
  const groups = head ? head.split(":") : [];
  if (tail !== undefined) {
    const rest = tail ? tail.split(":") : [];
    groups.push(...Array<string>(Math.max(8 - groups.length - rest.length, 0)).fill("0"), ...rest);
  }
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":");
}

/** IPs are few enough to guess, so they are hashed with the day's random salt. */
export const hashIp = (ip: string, salt: string) => sha256Hex(`ip:${salt}:${ip}`);

export function randomSalt(): string {
  return [...crypto.getRandomValues(new Uint8Array(32))]
    .map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
