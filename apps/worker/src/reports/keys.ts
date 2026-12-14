// The hashed keys a write is counted and stored under.
import { kyivDate } from "@svitlomap/shared";
import { daySalt } from "../db/rate.ts";
import { hashDevice, hashIp, ipNetwork } from "./hash.ts";

export interface Keys { deviceHash: string; ipHash: string }

export async function writerKeys(
  db: D1Database, request: Request, device: string, now: Date,
): Promise<Keys> {
  const ip = request.headers.get("cf-connecting-ip") ?? "none";
  const [deviceHash, ipHash] = await Promise.all([
    hashDevice(device),
    daySalt(db, kyivDate(now), now).then((salt) => hashIp(ipNetwork(ip), salt)),
  ]);
  return { deviceHash, ipHash };
}
