// Texts that name a city's sources and area (feature 3: every city says its own). Read when the
// text is shown, so a city switch changes them with the next render.
import { activeCitiesNow } from "./test-city.ts";
import { dataCityOf, getCity } from "./current-city.ts";

interface CitySources {
  hours: string;     // «Джерело:» in the schedule bar and the alert consent
  unpublished: string; // the schedule bar when the source has nothing for today
  addresses: string; // whose list a missing address is not in
  area: string;      // after «за межами»
}

const NOT_YET = "Графіка на сьогодні ще немає";

const SOURCES: Record<string, CitySources> = {
  lviv: {
    hours: "ЛОЕ", unpublished: "ЛОЕ не опублікувало графік на сьогодні", addresses: "ЛОЕ",
    area: "Львова та села Оброшине",
  },
  vinnytsia: {
    hours: "Світлобот", unpublished: NOT_YET, addresses: "Вінницяобленерго",
    area: "Вінниці та Стрижавки",
  },
  "ivano-frankivsk": {
    hours: "Світлобот", unpublished: NOT_YET, addresses: "Прикарпаттяобленерго",
    area: "Івано-Франківська",
  },
  khmelnytskyi: {
    hours: "Світлобот", unpublished: NOT_YET, addresses: "Хмельницькобленерго",
    area: "Хмельницького",
  },
  poltava: {
    hours: "Світлобот", unpublished: NOT_YET, addresses: "Полтаваобленерго", area: "Полтави",
  },
  chernivtsi: {
    hours: "Світлобот", unpublished: NOT_YET, addresses: "Чернівціобленерго", area: "Чернівців",
  },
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
