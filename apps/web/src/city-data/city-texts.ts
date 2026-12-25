// Texts that name a city's sources and area (feature 3: every city says its own). Read when the
// text is shown, so a city switch changes them with the next render.
import { activeCitiesNow } from "./test-city.ts";
import { dataCityOf, getCity } from "./current-city.ts";

interface CitySources {
  hours: string;     // «Джерело:» in the schedule bar and the alert consent
  addresses: string; // whose list a missing address is not in
  area: string;      // after «за межами»
}

const SOURCES: Record<string, CitySources> = {
  lviv: { hours: "ЛОЕ", addresses: "ЛОЕ", area: "Львова та села Оброшине" },
  vinnytsia: { hours: "Світлобот", addresses: "Вінницяобленерго", area: "Вінниці та Стрижавки" },
  "ivano-frankivsk": {
    hours: "Світлобот", addresses: "Прикарпаттяобленерго", area: "Івано-Франківська",
  },
  khmelnytskyi: { hours: "Світлобот", addresses: "Хмельницькобленерго", area: "Хмельницького" },
  poltava: { hours: "Світлобот", addresses: "Полтаваобленерго", area: "Полтави" },
  chernivtsi: { hours: "Світлобот", addresses: "Чернівціобленерго", area: "Чернівців" },
};

/** The open city's sources; Lviv's for a city without its own (the test city). */
export function openSources(): CitySources {
  return SOURCES[dataCityOf(getCity())] ?? SOURCES.lviv!;
}

/** «Львова та села Оброшине», or with several cities «Львова та села Оброшине, Вінниці та Стрижавки». */
export function areaNames(): string {
  const names = activeCitiesNow().map((city) => SOURCES[city.dataCity]?.area);
  return [...new Set(names.filter(Boolean))].join(", ");
}
