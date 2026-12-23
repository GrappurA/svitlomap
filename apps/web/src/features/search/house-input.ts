// A house number as people type it, made ready for the lookup. Pure logic.

/**
 * «№5», «буд. 5» and «5,» are 5. A dot, comma, backslash or space between two digits is a slash:
 * «5.7» is 5/7, not 57. Letters («9 а») and ranges («1-3») stay as typed.
 */
export function cleanHouse(typed: string): string {
  return typed
    .replace(/№|буд(?:инок)?\.?/giu, " ")
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/(?<=\d)(?:\s*[.,\\]\s*|\s+)(?=\d)/g, "/")
    .replace(/,/g, " ")
    .replace(/^[\s.\\]+|[\s.\\]+$/g, "");
}
