// Pure rules of "press and hold": one finger (or the mouse button) kept still for half a
// second. Moving, lifting or a second finger cancels it, so dragging and zooming never count.
export const HOLD_MS = 500;
export const MOVE_LIMIT = 10; // px; a still finger trembles a little

export interface PressHold {
  /** `first`: no other finger is down, so anything remembered from before is stale. */
  down(id: number, x: number, y: number, first: boolean): void;
  move(id: number, x: number, y: number): void;
  up(id: number): void;
  cancel(): void;
}

export function createPressHold(onHold: (x: number, y: number) => void): PressHold {
  const fingers = new Set<number>();
  let start: { id: number; x: number; y: number } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    clearTimeout(timer);
    start = null;
  };

  return {
    down(id, x, y, first) {
      cancel();
      if (first) fingers.clear();
      fingers.add(id);
      if (fingers.size > 1) return;
      start = { id, x, y };
      timer = setTimeout(() => {
        cancel();
        onHold(x, y);
      }, HOLD_MS);
    },
    move(id, x, y) {
      if (start?.id === id && Math.hypot(x - start.x, y - start.y) > MOVE_LIMIT) cancel();
    },
    up(id) {
      fingers.delete(id);
      if (start?.id === id) cancel();
    },
    cancel,
  };
}
