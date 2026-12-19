// Whether the city picker is open. A tiny store so a hint in the search can open it too.
import { useSyncExternalStore } from "react";

let open = false;
const listeners = new Set<() => void>();

function set(next: boolean): void {
  if (open === next) return;
  open = next;
  for (const listener of listeners) listener();
}

export const openCityPicker = () => set(true);
export const closeCityPicker = () => set(false);

export function useCityPickerOpen(): boolean {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    () => open,
  );
}
