// Texts of the guide that stops the phone asking for location every time (feature 1,
// docs/next-features-plan.md). Pictures come from scripts/location-guide/pictures.py.
import androidApps from "./pictures/android-apps.webp";
import androidChrome from "./pictures/android-chrome.webp";
import androidLocation from "./pictures/android-location.webp";
import androidPermissions from "./pictures/android-permissions.webp";
import androidWhileUsing from "./pictures/android-while-using.webp";

export type HelpOs = "ios" | "android";

export interface HelpStep {
  text: string;
  picture?: string;
  height?: number; // of a picture 640 wide, so the text does not jump while it loads
}

export const HELP_GUIDES: Record<HelpOs, { name: string; steps: HelpStep[]; after: string }> = {
  ios: {
    name: "iPhone",
    steps: [
      { text: "Відкрийте «Параметри» й виберіть «Приватність і безпека»." },
      { text: "Натисніть «Служби локації». Угорі перемикач «Служби локації» має бути увімкнений." },
      { text: "Прогорніть список униз і виберіть «Вебсайти Safari»." },
      { text: "Виберіть «Коли використовується програма». «Точна геопозиція» — увімкнено." },
    ],
    after: "Потім відкрийте SvitloMap знову. Якщо телефон спитає ще раз, натисніть «Дозволити».",
  },
  android: {
    name: "Android",
    steps: [
      { text: "Відкрийте «Налаштування» й виберіть «Додатки».", picture: androidApps, height: 178 },
      { text: "Виберіть Chrome. Якщо його немає серед нещодавніх, натисніть «Переглянути всі додатки».",
        picture: androidChrome, height: 290 },
      { text: "Натисніть «Дозволи».", picture: androidPermissions, height: 320 },
      { text: "Натисніть «Геодані» (на деяких телефонах — «Місцезнаходження»).",
        picture: androidLocation, height: 178 },
      { text: "Виберіть «Дозволяти, лише коли додаток використовується». «Точне "
        + "місцезнаходження» — увімкнено.", picture: androidWhileUsing, height: 569 },
    ],
    after: "Якщо SvitloMap і далі пише, що доступ заборонено, відкрийте svitlomap.online у Chrome, "
      + "натисніть значок ліворуч від адреси → «Дозволи» й увімкніть місцезнаходження. "
      + "Малюнки — з Android 17; на інших телефонах назви можуть трохи відрізнятися.",
  },
};

export const HELP_TEXTS = {
  title: "Доступ до місцезнаходження",
  why: "Місцезнаходження потрібне, щоб показати найближчі місця й перевірити звіт. Якщо "
    + "телефон питає дозвіл щоразу, налаштуйте один раз — і він перестане питати:",
} as const;
