// Texts and pictures of the install guide. Button names follow the Android screenshots
// and Apple's Ukrainian guide (docs/install-guide-plan.md); scripts/install-guide/pictures.py makes the pictures.
import androidAdd from "./pictures/android-add.webp";
import androidConfirm from "./pictures/android-confirm.webp";
import androidIcon from "./pictures/android-icon.webp";
import androidInstall from "./pictures/android-install.webp";
import androidMenu from "./pictures/android-menu.webp";
import iphoneAdd from "./pictures/iphone-add.webp";
import iphoneIcon from "./pictures/iphone-icon.webp";
import iphoneMenu from "./pictures/iphone-menu.webp";
import iphoneShare from "./pictures/iphone-share.webp";

export type GuideOs = "ios" | "android";

export interface Step {
  text: string;
  picture: string;
  height: number; // of a picture 640 wide, so the text does not jump while it loads
}

export const GUIDES: Record<GuideOs, { name: string; before?: string; steps: Step[]; after: string }> = {
  ios: {
    name: "iPhone",
    before: "Спершу додайте застосунок, а вже тоді зберігайте адреси: збережене в Safari "
      + "до нього не переноситься.",
    steps: [
      { text: "Унизу Safari натисніть «Поширити» — квадрат зі стрілкою вгору. Якщо його "
        + "не видно, спершу натисніть «…».", picture: iphoneShare, height: 301 },
      { text: "Прогорніть список униз і виберіть «На Початковий екран».",
        picture: iphoneMenu, height: 243 },
      { text: "Натисніть «Додати» вгорі праворуч. Якщо є перемикач «Відкрити як вебпрограму», "
        + "залиште його ввімкненим.", picture: iphoneAdd, height: 249 },
      { text: "Відкривайте SvitloMap з іконки на екрані.", picture: iphoneIcon, height: 263 },
    ],
    after: "Малюнки — із Safari. В інших браузерах кнопка «Поширити» може бути в іншому місці.",
  },
  android: {
    name: "Android",
    steps: [
      { text: "Натисніть ⋮ угорі праворуч.", picture: androidMenu, height: 71 },
      { text: "Виберіть «Додати на головний екран».", picture: androidAdd, height: 346 },
      { text: "Натисніть «Установити».", picture: androidInstall, height: 361 },
      { text: "Якщо телефон перепитає, натисніть «Додати на головний екран».",
        picture: androidConfirm, height: 391 },
      { text: "Відкривайте SvitloMap з іконки на екрані.", picture: androidIcon, height: 178 },
    ],
    after: "Малюнки — із Chrome. В інших браузерах назви можуть трохи відрізнятися.",
  },
};

export const INSTALL_TEXTS = {
  title: "На головний екран",
  why: "SvitloMap відкриватиметься з іконки на весь екран, як звичайний застосунок.",
  install: "Встановити",
  asking: "Зачекайте…",
  installed: "Готово! За кілька секунд іконка SvitloMap з’явиться на телефоні. "
    + "Якщо її немає на екрані, пошукайте у списку застосунків.",
  computer: "Відкрийте цю адресу на телефоні:",
  copy: "Скопіювати посилання",
  copied: "Скопійовано",
  inApp: {
    ios: "Ви відкрили SvitloMap усередині іншого застосунку. Звідси його не встановити: "
      + "скопіюйте посилання й відкрийте його в Safari.",
    android: "Ви відкрили SvitloMap усередині іншого застосунку. Звідси його не встановити: "
      + "скопіюйте посилання й відкрийте його в Chrome.",
  },
} as const;
