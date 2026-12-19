import { cityById } from "@svitlomap/shared";
import { useCurrentCity } from "../../city-data/use-current-city.ts";
import { openCityPicker } from "../../state/city-picker.ts";

/** A small quiet pill with the open city's name; opens the picker. */
export function CityChip() {
  const city = cityById(useCurrentCity());
  if (!city) return null;
  return (
    <button className="city-chip" aria-label={`Місто: ${city.name}. Змінити`} onClick={openCityPicker}>
      {city.name}
    </button>
  );
}
