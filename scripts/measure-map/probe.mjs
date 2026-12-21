// Runs in the measured page: finds the map and tells when something is drawn, and how evenly
// frames come. The app itself is not changed for it.
export function probe() {
  const LON = { lviv: [23, 25], vinnytsia: [27, 30] };
  const LAYERS = { zones: ["zones-fill"], listed: ["buildings-fill"], grey: ["buildings-unlisted-fill"] };
  const CHECK_MS = 50;
  let frames = [];
  const tick = (at) => {
    frames.push(at);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // React keeps the map in the state of the component around `.map-view`.
  function map() {
    const box = document.querySelector(".map-view");
    const key = box && Object.keys(box).find((name) => name.startsWith("__reactFiber$"));
    for (let fiber = box?.[key]; fiber; fiber = fiber.return) {
      for (let hook = fiber.memoizedState; hook && typeof hook === "object"; hook = hook.next) {
        if (typeof hook.memoizedState?.queryRenderedFeatures === "function") return hook.memoizedState;
      }
    }
    return null;
  }

  function drawn(what, city) {
    const found = map();
    if (!found?.style || !found.getLayer(LAYERS[what][0])) return false;
    const [west, east] = LON[city];
    return found.queryRenderedFeatures({ layers: LAYERS[what] }).some(({ geometry }) => {
      let at = geometry.coordinates;
      while (Array.isArray(at[0])) at = at[0];
      return at[0] > west && at[0] < east;
    });
  }

  window.probe = {
    map,
    /** Milliseconds from `since` until each of `what` is drawn for the city; null: not in time. */
    async wait(what, city, since, limit) {
      const times = {};
      while (performance.now() - since < limit && what.some((one) => !(one in times))) {
        for (const one of what) {
          if (!(one in times) && drawn(one, city)) times[one] = Math.round(performance.now() - since);
        }
        await new Promise((done) => setTimeout(done, CHECK_MS));
      }
      for (const one of what) times[one] ??= null;
      return times;
    },
    button: (text) => [...document.querySelectorAll("button")].find((button) => !button.disabled
      && (button.textContent.trim() === text || button.ariaLabel?.startsWith(text))),
    startFrames: () => void (frames = []),
    frames() {
      const gaps = frames.slice(1).map((at, index) => at - frames[index]);
      return { frames: frames.length, freeze: Math.round(Math.max(0, ...gaps)) };
    },
    async savedFiles() {
      if (!(await caches.has("city-data"))) return [];
      return (await (await caches.open("city-data")).keys()).map(({ url }) => new URL(url).pathname);
    },
  };
}
