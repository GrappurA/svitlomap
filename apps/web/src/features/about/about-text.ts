// Texts of the «Про застосунок» panel. The privacy lines must match what the Worker stores.
import type { FeedbackOutcome } from "../../state/feedback-api.ts";

export const ABOUT = [
  "SvitloMap — неофіційний застосунок, не пов’язаний з «Львівобленерго». Працює для Львова "
    + "та села Оброшине.",
  "Графік і адреси взяті з відкритих даних «Львівобленерго» і можуть бути неточними. "
    + "Будинки — з OpenStreetMap та «Адресного реєстру» Львівської міської ради (CC BY). "
    + "Місця — з OpenStreetMap та Overture Maps.",
  "Зараз це бета-версія для невеликої групи.",
];

export const PRIVACY = [
  "Без реєстрації. Телефон має випадковий номер, на сервері зберігається лише його хеш.",
  "«Мої місця» зберігаються на телефоні.",
  "Ваше місцеперебування перевіряється під час звіту й не зберігається. Звіт із «Моїх місць» "
    + "показується біля найближчого до вас будинку тієї самої підчерги.",
  "Останнє визначене місцезнаходження зберігається лише на телефоні, щоб не питати його знову "
    + "за кілька хвилин.",
  "Звіти видаляються через добу. Додані місця залишаються.",
  "Якщо увімкнено «Сповіщати», сервер зберігає точку й підчергу цього будинку та "
    + "технічну адресу для сповіщень, "
    + "доки ви їх не вимкнете або 30 днів не відкриватимете застосунок.",
  "Відгуки зберігаються на сервері до 90 днів, а копія надходить розробнику на пошту.",
  "Для захисту від зловживань хеш IP-адреси зберігається добу.",
  "Карту завантажує OpenFreeMap, тож цей сервіс бачить вашу IP-адресу.",
];

export const LOCATION_LINE = "Телефон питає дозвіл на місцезнаходження щоразу?";
export const LOCATION_BUTTON = "Як це виправити";

type Problem = Extract<FeedbackOutcome, { ok: false }>["problem"];

export const SENT = "Дякуємо! Відгук надіслано.";

export function problemText(problem: Problem): string {
  if (problem === "offline") return "Немає зв’язку. Спробуйте, коли з’явиться інтернет.";
  if (problem === "rate_limited") return "Забагато відгуків за добу. Спробуйте завтра.";
  return "Не вдалося надіслати. Спробуйте ще раз.";
}

/** Link to the monobank jar. Empty: the support line stays hidden until the link exists. */
export const SUPPORT_URL = "https://send.monobank.ua/jar/APv9NzLv6b";

export const SUPPORT_LINE = "Проєкт безкоштовний і без реклами. Якщо він вам допоміг, можна підтримати:";
export const SUPPORT_BUTTON = "☕ Підтримати на банку";

/** The link to show, or null when there is none (or it is not a web address). */
export function supportLink(url: string = SUPPORT_URL): string | null {
  const clean = url.trim();
  return /^https:\/\/\S+$/.test(clean) ? clean : null;
}
