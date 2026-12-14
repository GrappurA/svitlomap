// A random ID for this phone, made once and kept. It names no one; the server keeps a hash.
const KEY = "svitlomap.device";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let fallback: string | null = null; // when storage is blocked: one ID per app start

/** A version 4 UUID from 16 random bytes. */
export function uuidFromBytes(bytes: Uint8Array): string {
  const b = [...bytes.slice(0, 16)];
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const hex = b.map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function randomUuid(): string {
  // randomUUID needs a secure context; getRandomValues works everywhere.
  return uuidFromBytes(crypto.getRandomValues(new Uint8Array(16)));
}

export function deviceId(): string {
  try {
    const held = localStorage.getItem(KEY);
    if (held && UUID.test(held)) return held;
    const made = randomUuid();
    localStorage.setItem(KEY, made);
    return made;
  } catch {
    fallback ??= randomUuid();
    return fallback;
  }
}
