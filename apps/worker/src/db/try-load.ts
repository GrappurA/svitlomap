/** A schedule that cannot be loaded is unknown, not an error: the rest of the answer is useful. */
export async function tryLoad<T>(load: Promise<T>): Promise<{ value: T | null; failed: boolean }> {
  try {
    return { value: await load, failed: false };
  } catch (cause) {
    console.error("schedule load failed", cause);
    return { value: null, failed: true };
  }
}
