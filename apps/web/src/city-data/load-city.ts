// Loads the open city's set, at start and on every switch. Saved files are shown at once; the fresh manifest then says
// which to download, one after the other in load order, each shown as soon as it is there.
// A failed download keeps what is saved and is tried again at the next
// start or switch.
import { download, dropOldCache, readSaved, removeSaved, save, savedUrls } from "./city-cache.ts";
import { clearFiles, deliverFile, failFile } from "./city-files.ts";
import { cityFolder, dataCityOf, getCity, subscribeCity } from "./current-city.ts";
import { type FileStep, planFiles, savedNames } from "./file-plan.ts";
import { loadProgress } from "./load-progress.ts";
import { fetchManifest } from "./manifest.ts";

// The load of the data set on screen. A switch to another set aborts it: its downloads stop, and
// nothing of it reaches the screen or the progress badge any more.
let active: { data: string; abort: AbortController } | null = null;

async function showSaved(folder: string, step: FileStep, signal: AbortSignal): Promise<boolean> {
  if (!step.saved) return false;
  const blob = await readSaved(folder + step.saved).catch(() => null);
  if (blob && !signal.aborted) deliverFile(step.key, blob);
  return Boolean(blob);
}

async function fetchStep(
  folder: string, step: FileStep, shown: boolean, signal: AbortSignal,
): Promise<void> {
  if (!step.fetch) {
    if (!shown) failFile(step.key);
    return;
  }
  try {
    const url = folder + step.fetch.name;
    const blob = await download(url, (bytes) => {
      if (!signal.aborted) loadProgress.add(bytes);
    }, signal);
    if (!signal.aborted) deliverFile(step.key, blob); // shown first, saved after
    // Saved while the next file downloads. The old copy goes only once the new one is saved,
    // so offline there is always one.
    void save(url, blob).then(async (saved) => {
      if (saved) await removeSaved(step.obsolete.map((name) => folder + name));
    });
  } catch (cause) {
    if (signal.aborted) return;
    console.warn("city file", step.key, cause);
    if (!shown) failFile(step.key);
  }
}

async function load(city: string, signal: AbortSignal): Promise<void> {
  const folder = cityFolder(city);
  // The manifest is asked while the saved files are read.
  const manifest = fetchManifest(city, signal);
  const saved = savedNames(await savedUrls(), folder);
  const savedPlan = planFiles(saved, null);
  // One after the other, in load order: the map works through them in turn, so the zones never
  // wait behind the much bigger building files.
  const shown: boolean[] = [];
  for (const step of savedPlan.steps) {
    shown.push(await showSaved(folder, step, signal));
    if (signal.aborted) return;
  }
  const plan = planFiles(saved, await manifest);
  if (signal.aborted) return;
  if (plan.total > 0) loadProgress.start(plan.kind, plan.total);
  for (const [index, step] of plan.steps.entries()) {
    // Two saved versions, and the manifest names the older one: show that one instead.
    const other = !step.fetch && step.saved !== savedPlan.steps[index]!.saved;
    const ok = (other && (await showSaved(folder, step, signal))) || shown[index]!;
    if (signal.aborted) return;
    await fetchStep(folder, step, ok, signal);
    if (signal.aborted) return;
  }
  loadProgress.finish();
}

/** Starts loading the data of `city`; for a city whose data is on screen already, nothing. */
export function startCityLoad(city: string): void {
  const data = dataCityOf(city);
  if (active?.data === data) return;
  if (active) {
    active.abort.abort();
    loadProgress.finish();
    clearFiles();
  } else dropOldCache();
  const abort = new AbortController();
  active = { data, abort };
  void load(data, abort.signal);
}

/** Loads the open city now, and each city opened later. Returns the undo of the latter. */
export function followOpenCity(): () => void {
  startCityLoad(getCity());
  return subscribeCity(() => startCityLoad(getCity()));
}
