import "maplibre-gl/dist/maplibre-gl.css";
import "./map.css";
import { type Map as MapLibre, Marker } from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { MapViewProps, Point } from "../../app/contracts.ts";
import { BuildingPopup } from "./BuildingPopup.tsx";
import { updateBuildingPaint } from "./building-layer.ts";
import { subqueueStatuses } from "./building-paint.ts";
import { placeFeatures, statusKey } from "./place-info.ts";
import { setPlaceData } from "./place-layer.ts";
import { PlacePopup } from "./PlacePopup.tsx";
import { useMapPopup } from "./use-map-popup.ts";
import { useHighlightMarker } from "./use-highlight-marker.ts";
import { useLoneMarkers } from "./use-lone-markers.ts";
import { useMapHold } from "./use-map-hold.ts";
import { type Selection, useMapTap } from "./use-map-tap.ts";
import { useCurrentCity } from "../../city-data/use-current-city.ts";
import { FOCUS_ZOOM } from "./map-zoom.ts";
import { moveDuring } from "./city-flight.ts";
import { useCityMove } from "./use-city-move.ts";
import { useOutageMarkers } from "./use-outage-markers.ts";
import { useMaplibre } from "./use-maplibre.ts";
import { useReportOverrides } from "./use-report-overrides.ts";
import { updateZonePaint } from "./zone-layer.ts";

export function MapView(props: MapViewProps) {
  const { places, groups, hoursDate, feed, now, onReport, origin, focus, highlight } = props;
  const { onClearHighlight, onPickPoint, onPlacePoint, onPickBuilding } = props;
  // Recomputed every tick, but the key only changes when some subqueue changes colour.
  const statuses = subqueueStatuses(groups, now);
  const statusesKey = JSON.stringify(statuses);
  const stable = useMemo(() => statuses, [statusesKey]);
  const { containerRef, map } = useMaplibre(stable);

  useEffect(() => {
    if (!map) return;
    updateZonePaint(map, stable);
    updateBuildingPaint(map, stable);
  }, [map, stable]);
  const flight = useCityMove(map);
  useReportOverrides(map, feed, groups, now);
  useOutageMarkers(map, now);
  useLoneMarkers(map, feed, groups, now);

  const features = useMemo(
    () => placeFeatures(places, groups, feed, now), [places, groups, feed, now]);
  const placesKey = useMemo(() => statusKey(features), [features]);
  const featuresRef = useRef(features);
  featuresRef.current = features;
  useEffect(() => {
    if (map) setPlaceData(map, featuresRef.current);
  }, [map, places, placesKey]);

  const [selection, setSelection] = useState<Selection>(null);
  const close = () => setSelection(null);
  const city = useCurrentCity();
  useEffect(() => setSelection(null), [city]); // a popup of the city left behind
  const placeId = selection?.kind === "place" ? selection.id : null;
  // Kept by content, so a refreshed list does not reopen the popup and lose its message.
  const found = places.find((p) => p.id === placeId) ?? null;
  const place = useMemo(() => found, [JSON.stringify(found)]);
  const placeBody = useMapPopup(map, place, "260px", close);
  const building = selection?.kind === "building" ? selection.building : null;
  const buildingBody = useMapPopup(map, building, "270px", close);

  const placing = onPlacePoint !== null || onPickBuilding !== null;
  const hold = (point: Point) => {
    onClearHighlight();
    searchFrom(point);
  };
  const held = useMapHold(map, placing ? null : hold);
  useMapTap(map, held, setSelection, onClearHighlight, onPlacePoint, onPickBuilding);
  useEffect(() => {
    if (placing) close();
  }, [placing]);
  useOriginMarker(map, origin);
  useHighlightMarker(map, highlight);
  useEffect(() => {
    if (!map || !focus) return;
    const move = moveDuring(flight.current, focus, performance.now());
    if (!move) return; // the flight to the city already goes there
    map.flyTo({
      center: [focus.lon, focus.lat], zoom: Math.max(map.getZoom(), FOCUS_ZOOM), ...move,
    });
  }, [map, focus]);

  const searchFrom = (point: Point) => {
    onPickPoint(point);
    close();
  };

  return (
    <>
      <div ref={containerRef} className="map-view" />
      {building && buildingBody && createPortal(
        <BuildingPopup
          key={building.id} building={building} groups={groups} hoursDate={hoursDate} feed={feed} now={now}
          onReport={onReport} onSearchFrom={searchFrom}
        />,
        buildingBody,
      )}
      {place && placeBody && createPortal(
        <PlacePopup
          key={place.id} place={place} groups={groups} hoursDate={hoursDate} feed={feed} now={now}
          onReport={onReport}
        />,
        placeBody,
      )}
    </>
  );
}

function useOriginMarker(map: MapLibre | null, origin: MapViewProps["origin"]) {
  useEffect(() => {
    if (!map || !origin) return;
    const element = document.createElement("div");
    element.className = "origin-marker";
    element.setAttribute("aria-label", "Точка відліку");
    const marker = new Marker({ element }).setLngLat([origin.lon, origin.lat]).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, origin]);
}
