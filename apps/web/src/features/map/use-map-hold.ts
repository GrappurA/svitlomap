// Press and hold on the map (or a right click) picks a point. iPhones send web pages no
// long-press event, so the touch is timed here.
import type { Map as MapLibre } from "maplibre-gl";
import { type RefObject, useEffect, useRef } from "react";
import type { Point } from "../../app/contracts.ts";
import { createPressHold } from "./press-hold.ts";

/**
 * `onHold` is null while holding does nothing. The returned ref is true from a hold until the
 * next press: the tap that the same press ends with must be ignored.
 */
export function useMapHold(
  map: MapLibre | null, onHold: ((point: Point) => void) | null,
): RefObject<boolean> {
  const held = useRef(false);
  const latest = useRef(onHold);
  latest.current = onHold;

  useEffect(() => {
    if (!map) return;
    const area = map.getCanvasContainer();
    let mouse = false;

    const pick = (x: number, y: number) => {
      if (!latest.current) return;
      held.current = true;
      const box = area.getBoundingClientRect();
      const { lat, lng } = map.unproject([x - box.left, y - box.top]);
      latest.current({ lat, lon: lng });
    };
    const press = createPressHold((x, y) => {
      pick(x, y);
      if (held.current && !mouse) navigator.vibrate?.(30); // missing on iPhone
    });

    const down = (event: PointerEvent) => {
      held.current = false;
      mouse = event.pointerType === "mouse";
      if (event.button !== 0 || event.shiftKey) return press.cancel(); // shift: zoom to a box
      press.down(event.pointerId, event.clientX, event.clientY, event.isPrimary);
    };
    const move = (event: PointerEvent) => press.move(event.pointerId, event.clientX, event.clientY);
    const up = (event: PointerEvent) => press.up(event.pointerId);
    // Android sends this for a long press too; there the timer above already does the job.
    const menu = (event: MouseEvent) => {
      event.preventDefault();
      if (!mouse) return;
      press.cancel();
      pick(event.clientX, event.clientY);
    };

    area.addEventListener("pointerdown", down);
    area.addEventListener("contextmenu", menu);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      press.cancel();
      area.removeEventListener("pointerdown", down);
      area.removeEventListener("contextmenu", menu);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [map]);

  return held;
}
