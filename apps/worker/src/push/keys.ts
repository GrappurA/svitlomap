// P-256 keys as web push carries them: public keys uncompressed (65 bytes), private keys as d.
import { type Bytes, fromBase64url, toBase64url } from "./base64url.ts";

const CURVE = { name: "ECDH", namedCurve: "P-256" } as const;

/** Whether bytes look like an uncompressed P-256 point. */
export const isRawPublic = (bytes: Bytes | null): bytes is Bytes =>
  bytes !== null && bytes.byteLength === 65 && bytes[0] === 4;

export function importPublicEcdh(raw: Bytes): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", raw, CURVE, true, []);
}

/** True when the browser's p256dh key is a real point on the curve. */
export async function validPublicKey(base64: string): Promise<boolean> {
  const raw = fromBase64url(base64);
  if (!isRawPublic(raw)) return false;
  try {
    await importPublicEcdh(raw);
    return true;
  } catch {
    return false;
  }
}

/** A private key from its d and its uncompressed public key, for ECDH or ECDSA. */
export function importPrivate(
  d: string, publicRaw: Uint8Array, use: "ECDH" | "ECDSA",
): Promise<CryptoKey> {
  const jwk: JsonWebKey = {
    kty: "EC", crv: "P-256", d,
    x: toBase64url(publicRaw.slice(1, 33)), y: toBase64url(publicRaw.slice(33, 65)),
  };
  const usages: KeyUsage[] = use === "ECDH" ? ["deriveBits"] : ["sign"];
  return crypto.subtle.importKey("jwk", jwk, { name: use, namedCurve: "P-256" }, false, usages);
}

/** A new key pair in the form .dev.vars keeps: base64url public (65 bytes) and d. */
export async function newVapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
  const raw = new Uint8Array(
    await crypto.subtle.exportKey("raw", pair.publicKey) as ArrayBuffer);
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey) as JsonWebKey;
  return { publicKey: toBase64url(raw), privateKey: jwk.d! };
}
