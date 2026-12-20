// Pure: work that waits for the flight between cities to end. Putting the big building files on
// the map froze the flight (docs/city-switch-plan.md); they do not show until it has landed.
type Task = () => void;

export function createLandingGate() {
  let flying = false;
  const waiting = new Map<string, Task>();
  return {
    /** Runs the task now, or at the landing. A newer task of the same key replaces the older. */
    run(key: string, task: Task): void {
      if (flying) waiting.set(key, task);
      else task();
    },
    /** The old city's data goes: what waits for this key is no longer wanted. */
    drop: (key: string): void => void waiting.delete(key),
    takeOff(): void {
      flying = true;
    },
    land(): void {
      flying = false;
      const tasks = [...waiting.values()];
      waiting.clear();
      for (const task of tasks) task();
    },
  };
}

/** The one map's gate, shared by the flight and the building files. */
export const landingGate = createLandingGate();
