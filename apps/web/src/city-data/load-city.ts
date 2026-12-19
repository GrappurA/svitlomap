// Loads a city's set once per start. Saved files are shown at once; the fresh manifest then says
// which to download, one after the other in load order, each shown as soon as it is there.
// A failed download keeps what is saved and is tried again at the next start.
import { download, dropOldCache, readSaved, removeSaved, save, savedUrls } from "./city-cache.ts";
import { deliverFile, failFile } from "./city-files.ts";
import { cityFolder } from "./current-city.ts";
import { type FileStep, planFiles, savedNames } from "./file-plan.ts";
import { loadProgress } from "./load-progress.ts";
import { fetchManifest } from "./manifest.ts";

const started = new Set<string>();

async function showSaved(folder: string, step: FileStep): Promise<boolean> {
  if (!step.saved) return false;
  const blob = await readSaved(folder + step.saved).catch(() => null);
  if (blob) deliverFile(step.key, blob);
  return Boolean(blob);
}

async function fetchStep(folder: string, step: FileStep, shown: boolean): Promise<void> {
  if (!step.fetch) {
    if (!shown) failFile(step.key);
    return;
  }
  try {
    const url = folder + step.fetch.name;
    const blob = await download(url, loadProgress.add);
    deliverFile(step.key, blob); // shown first, saved after
    // Saved while the next file downloads. The old copy goes only once the new one is saved,
    // so offline there is always one.
    void save(url, blob).then(async (saved) => {
      if (saved) await removeSaved(step.obsolete.map((name) => folder + name));
    });
  } catch (cause) {
    console.warn("city file", step.key, cause);
    if (!shown) failFile(step.key);
  }
}

async function load(city: string): Promise<void> {
  const folder = cityFolder(city);
  // The manifest is asked while the saved files are read.
  const manifest = fetchManifest(city);
  const saved = savedNames(await savedUrls(), folder);
  const savedPlan = planFiles(saved, null);
  const shown = await Promise.all(savedPlan.steps.map((step) => showSaved(folder, step)));
  const plan = planFiles(saved, await manifest);
  if (plan.total > 0) loadProgress.start(plan.kind, plan.total);
  for (const [index, step] of plan.steps.entries()) {
    // Two saved versions, and the manifest names the older one: show that one instead.
    const other = !step.fetch && step.saved !== savedPlan.steps[index]!.saved;
    const ok = (other && (await showSaved(folder, step))) || shown[index]!;
    await fetchStep(folder, step, ok);
  }
  loadProgress.finish();
}

/** Starts loading `city` unless it was started already. */
export function startCityLoad(city: string): void {
  if (started.has(city)) return;
  started.add(city);
  dropOldCache();
  void load(city);
}
