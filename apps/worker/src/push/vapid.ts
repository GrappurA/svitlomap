// Identifying the server to push services (VAPID, RFC 8292): a short-lived ES256 JWT.
import { fromBase64url, toBase64url, utf8 } from "./base64url.ts";
import { importPrivate, isRawPublic } from "./keys.ts";

const LIFETIME_S = 12 * 60 * 60; // the RFC allows at most 24 hours

/**
 * Loaded once per request or cron run. `headers` holds the signed header per push service
 * origin, so a run of many pushes signs once per service (CPU on the free plan).
 */
export interface Vapid {
  publicKey: string;
  signingKey: CryptoKey;
  subject: string;
  headers: Map<string, Promise<string>>;
}

export interface VapidEnv {
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
}

/** The public key the browser subscribes with, or null when push is not set up. */
export function publicVapidKey(env: VapidEnv): string | null {
  const ok = isRawPublic(fromBase64url(env.VAPID_PUBLIC_KEY ?? "")) &&
    !!env.VAPID_PRIVATE_KEY && !!env.VAPID_SUBJECT;
  return ok ? env.VAPID_PUBLIC_KEY! : null;
}

/** Null when the keys are missing or unreadable. */
export async function loadVapid(env: VapidEnv): Promise<Vapid | null> {
  const publicKey = publicVapidKey(env);
  if (!publicKey) return null;
  try {
    const signingKey = await importPrivate(
      env.VAPID_PRIVATE_KEY!, fromBase64url(publicKey)!, "ECDSA");
    return { publicKey, signingKey, subject: env.VAPID_SUBJECT!, headers: new Map() };
  } catch {
    return null;
  }
}

const part = (value: unknown) => toBase64url(utf8(JSON.stringify(value)));

/** The Authorization header for a push to this endpoint; reused for the same service. */
export function vapidHeader(vapid: Vapid, endpoint: string, now: Date): Promise<string> {
  const origin = new URL(endpoint).origin;
  let header = vapid.headers.get(origin);
  if (!header) {
    header = signHeader(vapid, origin, now);
    // A failed signature is not kept, so the next push tries again.
    header.catch(() => vapid.headers.delete(origin));
    vapid.headers.set(origin, header);
  }
  return header;
}

async function signHeader(vapid: Vapid, origin: string, now: Date): Promise<string> {
  const claims = {
    aud: origin,
    exp: Math.floor(now.getTime() / 1000) + LIFETIME_S,
    sub: vapid.subject,
  };
  const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part(claims)}`;
  // WebCrypto gives ECDSA signatures as r || s, which is what JWS wants.
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" }, vapid.signingKey, utf8(unsigned));
  return `vapid t=${unsigned}.${toBase64url(new Uint8Array(signature))}, k=${vapid.publicKey}`;
}
