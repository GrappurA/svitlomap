// Pure Ukrainian texts of the alert switch.
import { ALERT_LIMITS } from "@svitlomap/shared";
import type { AlertProblem, SyncNotice } from "./alert-actions.ts";
import type { Blocker } from "./alert-model.ts";

export const ALERT_TEXTS = {
  switch: "Сповіщати, коли повернеться світло",
  consent: "Поки сповіщення увімкнені, сервер зберігатиме точку будинку за цією адресою " +
    "та підчергу. Назва лінії лишається на телефоні. Сповіщення прийде, коли люди поруч " +
    "повідомлять, що світло повернулось. Якщо не відкривати застосунок 30 днів, сповіщення " +
    "вимкнуться.",
  confirm: "Увімкнути",
  cancel: "Скасувати",
  on: "Сповіщення увімкнені.",
  off: "Вимкнути сповіщення",
  unconfirmed: "Сповіщення не підтверджені: вони можуть не приходити, але сервер може " +
    "досі зберігати точку будинку.",
  retry: "Увімкнути ще раз",
  busy: "Зачекайте…",
  removeFailed: "Лінію не видалено, бо не вдалося вимкнути її сповіщення.",
} as const;

export const BLOCKER_TEXTS: Record<Blocker, string> = {
  no_point: "Сповіщення недоступні: ця лінія збережена без будинку на карті або ще до появи " +
    "сповіщень. Додайте її знову через пошук адреси.",
  insecure: "Сповіщення працюють лише через захищене з’єднання (HTTPS).",
  ios_install: "На iPhone сповіщення працюють лише із застосунку на головному екрані: у Safari " +
    "натисніть «Поділитися», потім «На початковий екран» і відкрийте застосунок звідти.",
  unsupported: "Цей браузер не підтримує сповіщення.",
  old_worker: "Є оновлення застосунку. Щоб сповіщення працювали, повністю закрийте його " +
    "й відкрийте знову.",
  denied: "Сповіщення заборонені. Дозвольте їх для цього сайту в налаштуваннях браузера.",
  offline: "Увімкнути сповіщення можна, коли з’явиться інтернет.",
  no_key: "Сервер зараз не надсилає сповіщень.",
  limit: `Сповіщення можна увімкнути не більше ніж для ${ALERT_LIMITS.linesPerDevice} ліній. ` +
    "Вимкніть їх на іншій лінії.",
};

const REFUSED = "Сервер не прийняв запит. Оновіть застосунок і спробуйте ще раз.";

export const PROBLEM_TEXTS: Record<AlertProblem, string> = {
  offline: "Немає зв’язку з сервером. Спробуйте, коли з’явиться інтернет.",
  failed: "Сервер не відповів як слід. Спробуйте ще раз.",
  // Also the answer to a push service the server does not know.
  bad_request: "Сервер не прийняв запит чи підписку цього браузера. Оновіть застосунок " +
    "або спробуйте інший браузер.",
  too_large: REFUSED,
  too_far: REFUSED,
  not_found: REFUSED,
  outside_area: "Ця адреса за межами Львова, тож сповіщення для неї недоступні.",
  rate_limited: "Сервер відмовив: забагато змін за добу або вичерпано ліміт сповіщень. " +
    "Спробуйте пізніше.",
  permission: "Без дозволу на сповіщення увімкнути їх не можна.",
  no_key: BLOCKER_TEXTS.no_key,
  old_worker: BLOCKER_TEXTS.old_worker,
  subscribe: "Браузер не зміг оформити підписку на сповіщення. Спробуйте ще раз.",
  storage: "Не вдалося записати на телефон, тому сповіщення не увімкнені.",
};

const day = new Intl.DateTimeFormat("uk-UA", {
  timeZone: "Europe/Kyiv", day: "2-digit", month: "2-digit",
});

export function noticeText(notice: SyncNotice): string {
  switch (notice.kind) {
    case "turned_off":
      return "Сповіщення вимкнулися: телефон більше не може їх отримувати. Увімкніть ще раз.";
    case "expired":
      return "Сповіщення вимкнулися: понад 30 днів не вдавалося поновити їх на сервері. " +
        "Увімкніть ще раз.";
    case "unconfirmed":
      return "Не вдалося оновити підписку на сервері. Застосунок спробує ще раз, " +
        "коли буде зв’язок.";
    case "not_renewed":
      return "Не вдалося поновити сповіщення на сервері. Якщо так і не вдасться, вони " +
        `вимкнуться ${day.format(notice.until)}.`;
    case "old_worker":
      return BLOCKER_TEXTS.old_worker;
  }
}

/** Turning off failed: say what is still true. */
export function offFailedText(problem: AlertProblem): string {
  return `Не вдалося підтвердити вимкнення, сповіщення можуть ще надходити. ${PROBLEM_TEXTS[problem]}`;
}
