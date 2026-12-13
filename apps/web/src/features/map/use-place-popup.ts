// The popup of the tapped place; its status follows the schedule and the clock.
import type { MapPlace } from "@svitlomap/shared";
import { type Map as MapLibre, Popup } from "maplibre-gl";
import { useEffect, useRef } from "react";
import type { Groups } from "../../app/contracts.ts";
import { stateOf } from "./place-info.ts";
import { placePopupContent } from "./popup-content.ts";

/** Edges hidden under the app's own controls, so the popup flips away from them. */
function coveredEdges() {
  const top = document.querySelector(".home-top")?.getBoundingClientRect().bottom ?? 0;
  return { top: top + 8, bottom: 90, left: 0, right: 0 };
}

export function usePlacePopup(
  map: MapLibre | null, place: MapPlace | null, groups: Groups, now: Date, onClose: () => void,
): void {
  const popupRef = useRef<Popup | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!map || !place) return;
    const popup = new Popup({
      closeButton: true, closeOnClick: false, maxWidth: "260px", offset: 10, padding: coveredEdges(),
    })
      .setLngLat([place.lon, place.lat])
      .addTo(map);
    popup.on("close", () => {
      if (popupRef.current === popup) onCloseRef.current();
    });
    popupRef.current = popup;
    return () => {
      popupRef.current = null;
      popup.remove();
    };
  }, [map, place]);

  useEffect(() => {
    if (!place) return;
    popupRef.current?.setDOMContent(placePopupContent(place, stateOf(place, groups, now)));
  }, [map, place, groups, now]);
}
