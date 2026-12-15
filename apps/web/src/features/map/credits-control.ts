// Map credits behind the ⓘ: closed when the app opens, opened by a tap on it, closed by a tap
// anywhere else (which also does its usual job). The user's choice; OpenStreetMap's guidelines
// ask for credit visible at the start, see docs/ux-fixes-plan.md.
import { AttributionControl, type Map as MapLibre } from "maplibre-gl";

const SHOWN = "maplibregl-compact-show";

export function addCredits(map: MapLibre): void {
  map.addControl(new AttributionControl({ compact: true }), "bottom-right");
  const box = map.getContainer().querySelector<HTMLElement>(".maplibregl-ctrl-attrib");
  if (!box) return;
  // MapLibre opens the credits when it first makes them compact: with this class already
  // there it never does, and its own ⓘ button works as usual.
  box.classList.add("maplibregl-compact");
  box.classList.remove(SHOWN);
  box.removeAttribute("open");

  const closeOutside = (event: PointerEvent) => {
    if (!box.classList.contains(SHOWN) || box.contains(event.target as Node)) return;
    box.classList.remove(SHOWN);
    box.removeAttribute("open");
  };
  // Capture: the map and the panels may stop the event on its way.
  document.addEventListener("pointerdown", closeOutside, true);
  map.once("remove", () => document.removeEventListener("pointerdown", closeOutside, true));
}
