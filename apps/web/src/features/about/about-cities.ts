// The first lines of «Про застосунок» for the open city: what it is and where its data comes
// from. Each line is text and links. The other cities' wording is minimal on the user's decision
// (docs/two-cities-plan.md, «Decided»).
export type Piece = string | { text: string; href: string };

const LVIV: Piece[][] = [
  ["SvitloMap — неофіційний застосунок, не пов’язаний з «Львівобленерго»."],
  ["Графік і адреси взяті з відкритих даних «Львівобленерго» і можуть бути неточними. "
    + "Будинки — з OpenStreetMap та «Адресного реєстру» Львівської міської ради "
    + "Місця — з OpenStreetMap та Overture Maps."],
];

const VINNYTSIA: Piece[][] = [
  ["SvitloMap — неофіційний застосунок, дані можуть бути неточними"],
  ["Графіки: ", { text: "Світлобот", href: "" }, "",
    { text: "", href: "" },
    " Адреси та черги: «Вінницяобленерго». Дані можуть бути неточними."],
  ["Понад половина будинків поки сірі: їхньої підчерги немає у відкритому списку. Свою можна "
    + "обрати вручну, додавши адресу."],
  ["Будинки — з OpenStreetMap. Місця — з OpenStreetMap та Overture Maps."],
];

/** A city with Svitlobot's hours and its power company's addresses; `note` says what is missing. */
const svitlobot = (company: string, note?: string): Piece[][] => [
  ["SvitloMap — неофіційний застосунок, дані можуть бути неточними"],
  [`Графіки: Світлобот. Адреси та черги: «${company}». Дані можуть бути неточними.`],
  ...(note ? [[note]] : []),
  ["Будинки — з OpenStreetMap. Місця — з OpenStreetMap та Overture Maps."],
];

const BY_CITY: Record<string, Piece[][]> = {
  lviv: LVIV,
  vinnytsia: VINNYTSIA,
  "ivano-frankivsk": svitlobot("Прикарпаттяобленерго"),
  khmelnytskyi: svitlobot("Хмельницькобленерго"),
  poltava: svitlobot("Полтаваобленерго", "Близько 40% будинків з адресою поки сірі: їхньої "
    + "підчерги немає у відкритому списку. Свою можна обрати вручну, додавши адресу."),
};

const BETA: Piece[] = [""];

/** The lines for a data set (cities.ts dataCity); Lviv's for any other. */
export function aboutLines(dataCity: string): Piece[][] {
  return [...(BY_CITY[dataCity] ?? LVIV), BETA];
}
