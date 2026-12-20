// What the pictures show instead of live data: a made-up schedule with every colour on the map,
// and no residents' reports. Only the script's own browser gets it.
const pad = (n) => String(n).padStart(2, "0");

function kyiv() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Kyiv", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date());
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

/** Out now: 1.2, 3.1, 5.2, 6.1. Out within half an hour: 1.1, 2.2. The rest later or earlier. */
export function exampleSchedule() {
  const { year, month, day, hour, minute } = kyiv();
  const h = Number(hour);
  if (h < 5 || h > 16) throw new Error("Run it between 05:00 and 17:00 Kyiv time");
  const next = Number(minute) < 30 ? `${pad(h)}:30` : `${pad(h + 1)}:00`;
  const now = [{ from: `${pad(h - 1)}:00`, to: `${pad(h + 2)}:00` }];
  const soon = [{ from: next, to: `${pad(h + 4)}:00` }];
  const later = [{ from: `${pad(h + 3)}:00`, to: `${pad(h + 6)}:00` }];
  const twice = [{ from: `${pad(h - 4)}:00`, to: `${pad(h - 2)}:00` }, ...later];
  const date = `${year}-${month}-${day}`;
  return {
    date,
    groups: {
      1.1: soon, 1.2: now, 2.1: later, 2.2: soon, 3.1: now, 3.2: twice,
      4.1: twice, 4.2: later, 5.1: twice, 5.2: now, 6.1: now, 6.2: later,
    },
    sourceUpdatedAt: `${date} ${pad(h - 2)}:00`,
    fetchedAt: new Date().toISOString(),
    tomorrow: null,
  };
}

export const NO_REPORTS = { power: [], sockets: [], places: [] };
