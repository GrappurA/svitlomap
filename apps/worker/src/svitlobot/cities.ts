// The cities whose hours come from Svitlobot, one job each. A new city: an entry here, one in
// @svitlomap/shared cities.ts, its cron in wrangler.toml and its texts in the web app.
// Each has its own minutes, so cities never share one run's CPU limit. Lviv has */10. The free plan
// has 5 triggers, so two cities may share one that fires for each in turn: `minute` tells them apart.
export interface SvitlobotCity {
  city: string;    // cities.ts id: the key of its stored schedules and fetch state
  folder: string;  // under Svitlobot's timetables/
  nameGen: string; // «Графіки <nameGen> не оновлюються», in the owner's email
  cron: string;    // exactly as in wrangler.toml
  minute: number;  // of every ten: when its run is
}

export const SVITLOBOT_CITIES: readonly SvitlobotCity[] = [
  { city: "vinnytsia", folder: "vinnytsia", nameGen: "Вінниці", cron: "5-59/10 * * * *", minute: 5 },
  {
    city: "ivano-frankivsk", folder: "ivano_frankivsk", nameGen: "Івано-Франківська",
    cron: "2-59/10 * * * *", minute: 2,
  },
  { city: "khmelnytskyi", folder: "khmelnytskyi", nameGen: "Хмельницького", cron: "7-59/10 * * * *", minute: 7 },
  { city: "poltava", folder: "poltava", nameGen: "Полтави", cron: "4-59/5 * * * *", minute: 9 },
  { city: "chernivtsi", folder: "chernivtsi", nameGen: "Чернівців", cron: "4-59/5 * * * *", minute: 4 },
];

/** The city a trigger runs at this time; null for a trigger that is not Svitlobot's (Lviv's). */
export function svitlobotCityOf(cron: string | undefined, at: Date): SvitlobotCity | null {
  const own = SVITLOBOT_CITIES.filter((one) => one.cron === cron);
  if (own.length < 2) return own[0] ?? null;
  const minute = at.getUTCMinutes() % 10;
  const city = own.find((one) => one.minute === minute);
  if (!city) throw new Error(`no city for ${cron} at :${at.getUTCMinutes()}`);
  return city;
}
