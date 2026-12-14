// A popup at a tapped building or place. Its body is rendered by React into the returned
// element (BuildingPopup.tsx, PlacePopup.tsx), so buttons keep their state.
import { type Map as MapLibre, Popup } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { coveredEdges } from "./popup-edges.ts";
import { fitPopup } from "./popup-fit.ts";

const OFFSET = 10;

/** `at` must keep its identity while the popup should stay open. */
export function useMapPopup(
  map: MapLibre | null, at: { lat: number; lon: number } | null, maxWidth: string,
  onClose: () => void,
): HTMLElement | null {
  const [body, setBody] = useState<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!map || !at) return;
    const element = document.createElement("div");
    const popup = new Popup({
      closeButton: true, closeOnClick: false, maxWidth, offset: OFFSET, padding: coveredEdges(),
    })
      .setLngLat([at.lon, at.lat])
      .setDOMContent(element)
      .addTo(map);
    let open = true;
    popup.on("close", () => {
      if (open) onCloseRef.current();
    });
    // React fills the body after the popup is placed: place it again when its size changes,
    // so it still flips away from the edges, and move the map if it is too tall for either side.
    const resized = new ResizeObserver(() => {
      popup.setLngLat(popup.getLngLat());
      fitPopup(map, popup, OFFSET);
    });
    resized.observe(element);
    setBody(element);
    return () => {
      open = false;
      resized.disconnect();
      setBody(null);
      popup.remove();
    };
  }, [map, at, maxWidth]);

  return body;
}
