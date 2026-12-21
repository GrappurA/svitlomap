// The measured cases, one after another in one fresh browser. Times in milliseconds.
import { setTimeout as sleep } from "node:timers/promises";
import { openPhone } from "./phone.mjs";

const ALL_FILES = 5; // files of one city
const FLIGHT_MS = 1900;

export async function runCases(server, cpu) {
  const phone = await openPhone(server.url, cpu);
  const { run, until } = phone;
  const result = {};
  const put = (name, values) => {
    for (const [key, value] of Object.entries(values)) result[`${name}: ${key}`] = value;
  };
  const wait = (what, city, since = "0", limit = 60_000) =>
    run(`probe.wait(${JSON.stringify(what)}, "${city}", ${since}, ${limit})`);
  const saved = (city, count) => until(`probe.savedFiles().then((all) =>
    all.filter((path) => path.startsWith("/data/${city}/")).length === ${count})`);
  const settled = () => until("Boolean(probe.map()?.loaded()) && !probe.map().isMoving()");
  const tap = async (text) => {
    await until(`Boolean(probe.button(${JSON.stringify(text)}))`);
    await run(`probe.button(${JSON.stringify(text)}).click()`);
  };
  /** Opens the list, gives the picture its usual moment, picks the city. */
  const pick = async (name) => {
    await tap("Місто:");
    await sleep(600);
    await run(`window.since = performance.now(), probe.startFrames(), probe.button("${name}").click()`);
  };
  const flight = async (what, city) => {
    const times = wait(what, city, "since");
    await until(`performance.now() - since > ${FLIGHT_MS}`);
    const smooth = await run("probe.frames()");
    return { ...(await times), ...smooth };
  };

  try {
    server.setSlow(true);
    await phone.open();
    put("first visit", await wait(["zones"], "lviv"));
    await saved("lviv", ALL_FILES);
    result["first visit: all saved"] = Math.round(await run("performance.now()"));
    await until("Boolean(navigator.serviceWorker.controller)");

    // Вінниця's files and the background of both cities, saved for what follows.
    server.setSlow(false);
    await phone.open();
    await wait(["zones"], "lviv");
    await settled();
    await pick("Вінниця");
    await wait(["zones"], "vinnytsia", "since");
    await saved("vinnytsia", ALL_FILES);
    await settled();

    server.setSlow(true);
    await phone.open();
    put("saved open", await wait(["zones"], "lviv"));
    await settled();

    await run(`window.since = performance.now(), probe.startFrames(),
      probe.map().easeTo({ zoom: 15, duration: 500, essential: true }), 0`);
    put("first zoom in", { ...(await wait(["listed", "grey"], "lviv", "since")), ...(await run("probe.frames()")) });

    await run(`caches.delete("basemap-tiles")`);
    await phone.open();
    put("saved open, no background saved", await wait(["zones"], "lviv"));
    await settled();

    await pick("Вінниця");
    put("to Вінниця", await flight(["zones"], "vinnytsia"));
    await settled();
    await pick("Львів");
    put("to Львів", await flight(["zones"], "lviv"));
    await settled();

    await run("window.since = performance.now(), probe.startFrames()");
    await tap("Де я");
    put("«Де я»", await flight(["listed", "grey"], "vinnytsia"));
    return result;
  } finally {
    await phone.close();
  }
}
