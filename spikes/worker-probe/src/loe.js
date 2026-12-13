// Can a Worker reach LOE, and can it parse the schedule cheaply?
// Item 238 is "Today" (3 KB). The whole menu is 4 MB because it includes the archive.
const SCHEDULE_URL = "https://api.loe.lviv.ua/api/menu_items/238";
const STREETS_URL = "https://power-api.loe.lviv.ua/api/pw_streets?city.id=693&pagination=false";

async function fetchStatus(url) {
  const response = await fetch(url, { headers: { "user-agent": "svitlomap-probe" } });
  const text = await response.text();
  return { status: response.status, bytes: text.length, text };
}

export async function probeLoe() {
  const schedule = await fetchStatus(SCHEDULE_URL);
  const streets = await fetchStatus(STREETS_URL);
  const html = schedule.status === 200 ? JSON.parse(schedule.text).rawHtml : "";
  const groups = [...html.matchAll(/Група (\d\.\d)\. ([^<]+)/g)].map(
    (match) => `${match[1]} ${match[2].trim()}`,
  );
  return {
    schedule: { status: schedule.status, bytes: schedule.bytes, groups: groups.slice(0, 12) },
    streets: { status: streets.status, bytes: streets.bytes },
  };
}
