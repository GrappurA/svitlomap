// What a city calls its queues: «Підчерга 3.1», in Чернівці «Група 5».
import { countsGroups, type Subqueue, subqueueLabel } from "@svitlomap/shared";
import { getCity } from "./current-city.ts";

export interface QueueWords {
  title: string;                 // «Підчерга»
  one: string;                   // «підчерга»
  one4: string;                  // «оберіть підчергу»
  many2: string;                 // «кілька підчерг»
  on: string;                    // «будинок на підчерзі»
  short: string;                 // «Черга», in the narrow map popup
  label(subqueue: Subqueue): string;
}

/** Of the given city; the open one when none is given. */
export function queueWords(city: string = getCity()): QueueWords {
  const label = (subqueue: Subqueue) => subqueueLabel(city, subqueue);
  return countsGroups(city)
    ? { title: "Група", one: "група", one4: "групу", many2: "груп", on: "у групі", short: "Група", label }
    : {
      title: "Підчерга", one: "підчерга", one4: "підчергу", many2: "підчерг", on: "на підчерзі",
      short: "Черга", label,
    };
}
