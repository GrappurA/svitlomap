// «Відкрито Вінницю»: which switch the message is about. A tiny store, since the start-up check
// and «Де я» both switch the city by themselves.
import type { City } from "@svitlomap/shared";
import { useSyncExternalStore } from "react";

export interface CityToastState { from: City; to: City }

let shown: CityToastState | null = null;
const listeners = new Set<() => void>();

function set(next: CityToastState | null): void {
  shown = next;
  for (const listener of listeners) listener();
}

export const showCityToast = (toast: CityToastState) => set(toast);
export const closeCityToast = () => set(null);
export const cityToast = () => shown;

export function useCityToast(): CityToastState | null {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    cityToast,
  );
}
