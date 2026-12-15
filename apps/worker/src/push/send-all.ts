// Sends many pushes a few at a time, in order. A Worker keeps at most 6 connections open; a push
// started beyond that would spend its own timeout waiting for a free one.

export const PUSHES_AT_ONCE = 6;

/** `send` for every item, at most PUSHES_AT_ONCE running; results in the order of `items`. */
export async function sendAll<T, R>(
  items: readonly T[], send: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await send(items[index]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PUSHES_AT_ONCE, items.length) }, worker));
  return results;
}
