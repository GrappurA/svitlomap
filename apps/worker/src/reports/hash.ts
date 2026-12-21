// One-way hashes, so stored rows never hold a device ID or an IP.

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Device IDs are random UUIDs, so an unsalted hash cannot be reversed by guessing. */
export const hashDevice = (device: string) => sha256Hex(`device:${device}`);

/** The eight groups of a plain IPv6 address, without leading zeros; null for IPv4 or mapped IPv4. */
function ipv6Groups(ip: string): string[] | null {
  if (!ip.includes(":") || ip.includes(".")) return null;
  const [head, tail] = ip.toLowerCase().split("::");
  const groups = head ? head.split(":") : [];
  if (tail !== undefined) {
    const rest = tail ? tail.split(":") : [];
    groups.push(...Array<string>(Math.max(8 - groups.length - rest.length, 0)).fill("0"), ...rest);
  }
  return groups.map((group) => group.replace(/^0+(?=.)/, ""));
}

/**
 * What an address is limited as. One IPv6 subscriber holds a whole /64, so only those four groups
 * count; an IPv4 address, also in its mapped form, counts whole.
 */
export function ipNetwork(ip: string): string {
  if (!ip.includes(":")) return ip;
  if (ip.includes(".")) return ip.slice(ip.lastIndexOf(":") + 1);
  return ipv6Groups(ip)!.slice(0, 4).join(":");
}

/**
 * The IPv6 /48 an address is in, for the wider alert limit (audit F3): one person can be given
 * many /64s. Null for IPv4, which has no such count.
 */
export function ipWideNetwork(ip: string): string | null {
  return ipv6Groups(ip)?.slice(0, 3).join(":") ?? null;
}

/** IPs are few enough to guess, so they are hashed with the day's random salt. */
export const hashIp = (ip: string, salt: string) => sha256Hex(`ip:${salt}:${ip}`);

export function randomSalt(): string {
  return [...crypto.getRandomValues(new Uint8Array(32))]
    .map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
