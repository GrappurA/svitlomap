import { useSyncExternalStore } from "react";
import { locationHint } from "../state/location-hint.ts";

/** Once, on an iPhone home-screen app, the first time the app asks for the location. */
export function LocationHint({ onOpen }: { onOpen(): void }) {
  const showing = useSyncExternalStore(locationHint.subscribe, locationHint.getState);
  if (!showing) return null;
  return (
    <div className="location-hint" role="status">
      <button onClick={() => { locationHint.close(); onOpen(); }}>
        Щоб телефон не питав щоразу — налаштуйте один раз
      </button>
      <button aria-label="Закрити" onClick={locationHint.close}>✕</button>
    </div>
  );
}
