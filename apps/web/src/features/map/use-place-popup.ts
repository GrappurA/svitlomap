// The popup of the tapped place; its status follows the schedule and the clock.
import type { MapPlace } from "@svitlomap/shared";
import { type Map as MapLibre, Popup } from "maplibre-gl";
import { useEffect, useRef } from "react";
import type { Groups } from "../../app/contracts.ts";
import { stateOf } from "./place-info.ts";
import { placePopupContent } from "./popup-content.ts";

export function usePlacePopup(
  map: MapLibre | null, place: MapPlace | null, groups: Groups, now: Date, onClose: () => void,
): void {
  const popupRef = useRef<Popup | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!map || !place) return;
    const popup = new Popup({ closeButton: true, closeOnClick: false, maxWidth: "260px", offset: 10 })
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
