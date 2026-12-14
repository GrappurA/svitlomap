// Pure parsing and validation of query parameters.

export function positiveInteger(text: string | null): number | null {
  if (text === null || !/^[1-9]\d{0,8}$/.test(text)) return null;
  return Number(text);
}
