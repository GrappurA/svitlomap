// The cities whose hours come from Svitlobot, one job each. A new city: an entry here, one in
// @svitlomap/shared cities.ts, its cron in wrangler.toml and its texts in the web app.
// Each has its own minutes, so cities never share one run's CPU limit. Lviv has */10.
export interface SvitlobotCity {
  city: string;    // cities.ts id: the key of its stored schedules and fetch state
  folder: string;  // under Svitlobot's timetables/
  nameGen: string; // «Графіки <nameGen> не оновлюються», in the owner's email
  cron: string;    // exactly as in wrangler.toml
}

export const SVITLOBOT_CITIES: readonly SvitlobotCity[] = [
  { city: "vinnytsia", folder: "vinnytsia", nameGen: "Вінниці", cron: "5-59/10 * * * *" },
  { city: "ivano-frankivsk", folder: "ivano_frankivsk", nameGen: "Івано-Франківська", cron: "2-59/10 * * * *" },
  { city: "khmelnytskyi", folder: "khmelnytskyi", nameGen: "Хмельницького", cron: "7-59/10 * * * *" },
  { city: "poltava", folder: "poltava", nameGen: "Полтави", cron: "9-59/10 * * * *" },
];
