// The first lines of «Про застосунок» for the open city: what it is and where its data comes
// from. Each line is text and links. Вінниця's credit is the one approved for Svitlobot's
// CC BY 4.0 licence (docs/next-features-plan.md, «Re-grill, feature 3»).
export type Piece = string | { text: string; href: string };

const LVIV: Piece[][] = [
  ["SvitloMap — неофіційний застосунок, не пов’язаний з «Львівобленерго». Працює для Львова "
    + "та села Оброшине."],
  ["Графік і адреси взяті з відкритих даних «Львівобленерго» і можуть бути неточними. "
    + "Будинки — з OpenStreetMap та «Адресного реєстру» Львівської міської ради (CC BY). "
    + "Місця — з OpenStreetMap та Overture Maps."],
];

const VINNYTSIA: Piece[][] = [
  ["SvitloMap — неофіційний застосунок, не пов’язаний з «Вінницяобленерго». Працює для Вінниці "
    + "та Стрижавки."],
  ["Графіки: ", { text: "Світлобот", href: "https://svitlobot.in.ua" }, " (svitlobot.in.ua), ",
    { text: "CC BY 4.0", href: "https://creativecommons.org/licenses/by/4.0/deed.uk" },
    ", формат змінено. Адреси та черги: «Вінницяобленерго». Дані можуть бути неточними."],
  ["Понад половина будинків поки сірі: їхньої підчерги немає у відкритому списку. Свою можна "
    + "обрати вручну, додавши адресу."],
  ["Будинки — з OpenStreetMap. Місця — з OpenStreetMap та Overture Maps."],
];

const BETA: Piece[] = ["Зараз це бета-версія для невеликої групи."];

/** The lines for a data set (cities.ts dataCity); Lviv's for any other. */
export function aboutLines(dataCity: string): Piece[][] {
  return [...(dataCity === "vinnytsia" ? VINNYTSIA : LVIV), BETA];
}
