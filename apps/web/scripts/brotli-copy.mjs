// Brotli at the highest level, with the largest window the browsers accept. Cloudflare compresses
// at a low level on the fly; this copy is about half the size (docs/next-features-plan.md).
import { brotliCompressSync, constants } from "node:zlib";

export function brotliMax(bytes) {
  return brotliCompressSync(bytes, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
      [constants.BROTLI_PARAM_LGWIN]: constants.BROTLI_MAX_WINDOW_BITS,
      [constants.BROTLI_PARAM_SIZE_HINT]: bytes.length,
    },
  });
}
