// Base64url without padding, as web push keys and JWTs use it.

/** Bytes WebCrypto takes: not backed by a shared buffer. */
export type Bytes = Uint8Array<ArrayBuffer>;

const URL_SAFE = /^[A-Za-z0-9_-]*$/;

export function toBase64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Null for anything but unpadded base64url. */
export function fromBase64url(text: string): Bytes | null {
  if (!URL_SAFE.test(text) || text.length % 4 === 1) return null;
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function concat(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.byteLength, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return out;
}

export const utf8 = (text: string): Bytes => new Uint8Array(new TextEncoder().encode(text));
