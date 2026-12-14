// Names of place categories and the mark of an added place, shared by several screens.
import type { PlaceCategory } from "@svitlomap/shared";

export const CATEGORY_NAMES: Record<PlaceCategory, string> = {
  cafe: "Кафе",
  restaurant: "Ресторан",
  fast_food: "Фастфуд",
  bar: "Бар",
  library: "Бібліотека",
  other: "Інше",
};

export const USER_PLACE_MARK = "додано користувачем";
