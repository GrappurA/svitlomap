// A picture of the land between the cities, under the map while it flies: the background tiles
// cannot keep up with the flight and would leave it empty. Made by scripts/flight-picture/make.mjs.
// Downloaded only when a switch is likely (the city list opens) or under way.
import type { ImageSource, Map as MapLibre } from "maplibre-gl";
import bounds from "./flight-picture.json";
import pictureUrl from "./flight-picture.webp";

const ID = "flight-picture";
/** Full below the first zoom, gone from the second: the flight starts and lands at 13 or nearer. */
const FULL_ZOOM = 12;
const GONE_ZOOM = 12.9;

export function createFlightPicture(map: MapLibre) {
  let loading: Promise<void> | null = null;
  let flying = false;

  const show = () => {
    if (!flying || !map.style || !map.getSource(ID) || map.getLayer(ID)) return;
    const above = map.getStyle().layers.find((layer) => layer.type !== "background")?.id;
    map.addLayer({
      id: ID, type: "raster", source: ID, maxzoom: GONE_ZOOM,
      paint: {
        "raster-fade-duration": 0,
        "raster-opacity": ["interpolate", ["linear"], ["zoom"], FULL_ZOOM, 1, GONE_ZOOM, 0],
      },
    }, above);
  };

  const fetchPicture = async () => {
    const response = await fetch(pictureUrl);
    if (!response.ok) throw new Error(`${response.status}`);
    const image = await createImageBitmap(await response.blob());
    if (!map.style || map.getSource(ID)) return; // the map is gone
    const { west, south, east, north } = bounds;
    map.addSource(ID, {
      type: "image",
      coordinates: [[west, north], [east, north], [east, south], [west, south]],
    });
    map.getSource<ImageSource>(ID)?.updateImage({ image });
    show();
  };

  /** Without the picture the flight goes on as it is; the next switch asks for it again. */
  const load = (): void => {
    loading ??= fetchPicture().catch((cause: unknown) => {
      loading = null;
      console.warn(ID, cause);
    });
  };

  return {
    load,
    takeOff(): void {
      flying = true;
      load();
      show();
    },
    land(): void {
      flying = false;
      if (map.style && map.getLayer(ID)) map.removeLayer(ID);
    },
  };
}
