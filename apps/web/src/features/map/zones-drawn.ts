// Tells the update screen when the coloured zones are really on the screen. It does not wait for the
// background map, so it also ends offline.
import type { Map as MapLibre } from "maplibre-gl";
import { updateScreen } from "../../app/update-screen.ts";
import { currentFile } from "../../city-data/city-files.ts";

export function reportZonesDrawn(map: MapLibre): void {
  if (!updateScreen.active()) return;
  updateScreen.reach("mapReady");
  let read = false;
  const onRender = () => {
    const file = currentFile("zones");
    if (!file || (file.blob && !map.isSourceLoaded("zones"))) return;
    // Loaded now, maybe just after this frame: the next one surely shows them.
    if (!read) {
      read = true;
      updateScreen.reach("zonesRead");
      return map.triggerRepaint();
    }
    map.off("render", onRender);
    updateScreen.reach("drawn");
  };
  map.on("render", onRender);
  map.triggerRepaint();
}
