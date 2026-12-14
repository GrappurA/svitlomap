// Pure: adds missing push keys to the text of apps/worker/.dev.vars, never replacing one.

export const DEFAULT_SUBJECT = "mailto:nburov06@gmail.com";

export interface VapidPair { publicKey: string; privateKey: string }

export type Merge =
  | { ok: true; text: string; added: string[] }
  | { ok: false; reason: string };

function has(text: string, name: string): boolean {
  return new RegExp(`^\\s*${name}\\s*=`, "m").test(text);
}

/** `pair` is only used when neither key is there; a lone key would not match a new one. */
export function mergeVapidVars(text: string, pair: VapidPair, subject = DEFAULT_SUBJECT): Merge {
  const hasPublic = has(text, "VAPID_PUBLIC_KEY");
  const hasPrivate = has(text, "VAPID_PRIVATE_KEY");
  if (hasPublic !== hasPrivate) {
    return { ok: false, reason: "only one of VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY is set" };
  }
  const lines: string[] = [];
  const added: string[] = [];
  if (!hasPublic) {
    lines.push(`VAPID_PUBLIC_KEY="${pair.publicKey}"`, `VAPID_PRIVATE_KEY="${pair.privateKey}"`);
    added.push("VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY");
  }
  if (!has(text, "VAPID_SUBJECT")) {
    lines.push(`VAPID_SUBJECT="${subject}"`);
    added.push("VAPID_SUBJECT");
  }
  if (!lines.length) return { ok: true, text, added };
  const head = text && !text.endsWith("\n") ? `${text}\n` : text;
  return { ok: true, text: `${head}${lines.join("\n")}\n`, added };
}
