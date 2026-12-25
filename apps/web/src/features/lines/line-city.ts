// Pure: which city a saved line belongs to.
import { DEFAULT_CITY } from "@svitlomap/shared";
import type { SavedLine } from "./line-model.ts";

/** Lines saved before several cities have no city: they are Lviv's. */
export const lineCity = (line: Pick<SavedLine, "city">): string => line.city ?? DEFAULT_CITY;
