import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPressHold, HOLD_MS } from "../src/features/map/press-hold.ts";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const setup = () => {
  const onHold = vi.fn();
  return { onHold, press: createPressHold(onHold) };
};

describe("press and hold", () => {
  it("fires once while the finger is still down, despite a tremble", () => {
    const { onHold, press } = setup();
    press.down(1, 50, 60, true);
    press.move(1, 54, 63);
    vi.advanceTimersByTime(HOLD_MS - 1);
    expect(onHold).not.toHaveBeenCalled();
    vi.advanceTimersByTime(HOLD_MS);
    expect(onHold.mock.calls).toEqual([[50, 60]]);
  });

  it.each([
    ["a tap", (p: ReturnType<typeof createPressHold>) => p.up(1)],
    ["a drag", (p: ReturnType<typeof createPressHold>) => p.move(1, 80, 60)],
    ["a second finger", (p: ReturnType<typeof createPressHold>) => p.down(2, 90, 90, false)],
  ])("ignores %s", (_name, act) => {
    const { onHold, press } = setup();
    press.down(1, 50, 60, true);
    vi.advanceTimersByTime(200);
    act(press);
    vi.advanceTimersByTime(HOLD_MS * 2);
    expect(onHold).not.toHaveBeenCalled();
  });

  it("works again after a finger whose end was never seen", () => {
    const { onHold, press } = setup();
    press.down(1, 50, 60, true);
    press.down(2, 90, 90, false);
    press.down(3, 10, 20, true);
    vi.advanceTimersByTime(HOLD_MS);
    expect(onHold.mock.calls).toEqual([[10, 20]]);
  });
});
