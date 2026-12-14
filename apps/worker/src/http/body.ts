// Reading a size-capped JSON body. The body is never logged: it holds the phone's position.

export type BodyResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: "bad_request" | "too_large" };

const isJson = (type: string | null) =>
  /^application\/json\s*(;|$)/i.test(type?.trim() ?? "");

export async function readJson(request: Request, maxBytes: number): Promise<BodyResult> {
  if (!isJson(request.headers.get("content-type"))) return { ok: false, reason: "bad_request" };
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return { ok: false, reason: "too_large" };
  if (!request.body) return { ok: false, reason: "bad_request" };

  // The declared length may be missing or wrong, so the stream is counted as it is read.
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return { ok: false, reason: "too_large" };
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, reason: "bad_request" };
  }
}
