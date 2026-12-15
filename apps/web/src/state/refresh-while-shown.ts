// Timed refreshes that stop while the page is hidden, so a forgotten tab asks the server nothing.

/**
 * Loads now, then every `intervalMs` while the page is shown, at once when it is shown again and
 * when the connection returns. Gives back the function that stops it.
 */
export function refreshWhileShown(load: () => void, intervalMs: number): () => void {
  let timer: ReturnType<typeof setInterval> | undefined;
  const shown = () => document.visibilityState === "visible";
  const pause = () => {
    clearInterval(timer);
    timer = undefined;
  };
  const resume = () => {
    pause();
    if (shown()) timer = setInterval(load, intervalMs);
  };
  const onVisibility = () => {
    resume();
    if (shown()) load();
  };
  const onOnline = () => {
    if (shown()) load(); // a hidden page loads when it is shown
  };

  load();
  resume();
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("online", onOnline);
  return () => {
    pause();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("online", onOnline);
  };
}
