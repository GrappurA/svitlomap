// The full-screen «Встановлюю оновлення…»: how far the update is, by the steps really reached.
// No browser code here: app/update-screen.ts draws it, index.html shows it right after the reload.
export const UPDATE_STEPS = {
  tapped: 0, takenOver: 15, opened: 25, running: 40, mapReady: 60, zonesRead: 90, drawn: 100,
} as const;
export type UpdateStep = keyof typeof UPDATE_STEPS;

export interface UpdateScreenView {
  open(): void;
  percent(value: number): void;
  close(done: boolean): void; // done: 100% is shown first, then it fades into the map
}

/** `from`: the step an update is at when the page opens, null at an ordinary start. */
export function createUpdateScreen(view: UpdateScreenView, from: UpdateStep | null) {
  let shown: number | null = from && UPDATE_STEPS[from];
  let tapped = false; // started on this page, not before the reload

  const move = (value: number) => {
    if (shown === null || value <= shown) return; // never back
    shown = value;
    view.percent(value);
  };

  return {
    active: () => shown !== null,
    start() {
      tapped = true;
      shown = UPDATE_STEPS.tapped;
      view.open();
      view.percent(shown);
    },
    reach(step: UpdateStep) {
      if (shown === null) return;
      move(UPDATE_STEPS[step]);
      if (step !== "drawn") return;
      shown = null;
      view.close(true);
    },
    /** City data that was never saved here: it downloads between «map ready» and «zones read». */
    download(received: number, total: number) {
      const { mapReady, zonesRead } = UPDATE_STEPS;
      const part = total > 0 ? Math.min(1, received / total) : 0;
      move(mapReady + Math.floor((zonesRead - mapReady) * part));
    },
    /** The new version did not take over: back to the app as it was. A screen that came with the
     *  page stays: then «ready» is only about a still newer version. */
    cancel() {
      if (shown === null || !tapped) return;
      shown = null;
      view.close(false);
    },
  };
}
