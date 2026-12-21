// The hashed keys a write is counted and stored under.
import { kyivDate } from "@svitlomap/shared";
import { daySalt } from "../db/rate.ts";
import { hashDevice, hashIp, ipNetwork, ipWideNetwork } from "./hash.ts";

/** `wideHash`: the IPv6 /48, only when asked for (alerts, audit F3) and only for IPv6. */
export interface Keys { deviceHash: string; ipHash: string; wideHash?: string }

export async function writerKeys(
  db: D1Database, request: Request, device: string, now: Date, { wide = false } = {},
): Promise<Keys> {
  const ip = request.headers.get("cf-connecting-ip") ?? "none";
  const [deviceHash, salt] = await Promise.all([hashDevice(device), daySalt(db, kyivDate(now), now)]);
  const ipHash = await hashIp(ipNetwork(ip), salt);
  const network = wide ? ipWideNetwork(ip) : null;
  if (!network) return { deviceHash, ipHash };
  return { deviceHash, ipHash, wideHash: await hashIp(`/48 ${network}`, salt) };
}
