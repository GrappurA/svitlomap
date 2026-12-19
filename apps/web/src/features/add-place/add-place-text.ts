// Ukrainian messages of the add-a-place form.
import type { AddPlaceProblem } from "../../app/contracts.ts";
import { areaNames } from "../../city-data/city-texts.ts";

const FAILED = "Не вдалося додати місце. Спробуйте ще раз.";
const REFUSED = "Сервер не прийняв це місце. Оновіть застосунок і спробуйте ще раз.";

export const outsideArea = () => `Ця точка за межами ${areaNames()}. Виберіть іншу.`;
export const BAD_NAME = "Введіть назву без прихованих символів, до 60 знаків.";
export const ADDED =
  "Місце додано. Воно вже на карті та в «Де зарядитись» з позначкою «додано користувачем».";

export const ADD_PLACE_MESSAGES: Record<AddPlaceProblem, string> = {
  offline: "Немає з’єднання з інтернетом. Додати можна, коли воно повернеться.",
  failed: FAILED,
  bad_request: REFUSED,
  too_large: REFUSED,
  get outside_area() { return outsideArea(); },
  rate_limited: "Забагато нових місць за добу з цього телефона чи вашої мережі. " +
    "Спробуйте завтра.",
  // The server does not answer a new place with these two.
  too_far: FAILED,
  not_found: FAILED,
};
