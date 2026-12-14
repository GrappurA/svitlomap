import { useSyncExternalStore } from "react";
import { addSavedLine, getLinesSnapshot, subscribeLines } from "./line-store.ts";

export function useLines() {
  const { lines, failed } = useSyncExternalStore(subscribeLines, getLinesSnapshot);
  return { lines, failed, add: addSavedLine };
}
