// Draws the update screen into #update-screen of index.html. That page holds its markup, style and the
// script that shows it again after the reload, since it must be there before this code runs.
import { createUpdateScreen, type UpdateScreenView } from "../state/update-screen.ts";

const KEY = "svitlomap.updating"; // index.html reads it too
const COUNT_MS = 250;
const FADE_MS = 400;               // the transition in index.html

const element = () => document.getElementById("update-screen");

function mark(on: boolean): void {
  try {
    if (on) sessionStorage.setItem(KEY, String(Date.now()));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Blocked storage: the screen then ends at the reload.
  }
}

let from = 0;
let frame = 0;
let closing: ReturnType<typeof setTimeout>[] = [];

/** Counts up to `value`; when the phone is too busy to draw, it jumps. */
function countTo(value: number): void {
  const text = element()?.querySelector("[data-percent]");
  if (!text) return;
  cancelAnimationFrame(frame);
  const start = performance.now();
  const base = Math.min(from, value);
  const tick = (now: number) => {
    const part = Math.min(1, Math.max(0, now - start) / COUNT_MS);
    from = Math.round(base + (value - base) * part);
    text.textContent = `${from}%`;
    if (part < 1) frame = requestAnimationFrame(tick);
  };
  tick(start);
  frame = requestAnimationFrame(tick);
}

const view: UpdateScreenView = {
  open() {
    mark(true);
    from = 0;
    closing.forEach(clearTimeout);
    const screen = element();
    if (!screen) return;
    screen.classList.remove("leaving");
    screen.hidden = false;
  },
  percent: countTo,
  close(done) {
    mark(false);
    const screen = element();
    if (!screen) return;
    const wait = done ? COUNT_MS : 0;
    closing = [
      setTimeout(() => screen.classList.add("leaving"), wait),
      setTimeout(() => { screen.hidden = true; }, wait + FADE_MS),
    ];
  },
};

const openedByUpdate = element()?.hidden === false;
if (openedByUpdate) from = 25; // what index.html shows
export const updateScreen = createUpdateScreen(view, openedByUpdate ? "opened" : null);
