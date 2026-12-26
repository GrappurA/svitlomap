// Pure: VOE's street name to one of our streets. A wrong street would show a false outage, so
// anything not certain is left out: the same words, a first name VOE shortens to its letter, or a
// pair checked by hand (scripts/import/vinnytsia/name_pairs.py).
export interface OurStreet { id: number; name: string; type: string }

const TYPES: Record<string, string> = {
  "вулиця": "вулиця", "вул": "вулиця", "проспект": "проспект", "просп": "проспект",
  "площа": "площа", "пл": "площа", "провулок": "провулок", "пров": "провулок",
  "бульвар": "бульвар", "узвіз": "узвіз", "шосе": "шосе", "тупик": "тупик", "алея": "алея",
  "дорога": "дорога", "проізд": "проїзд",
};

/** Ours without the first name, or with one VOE adds: words as `wordsOf` gives them. */
const SURNAME_ONLY = new Map([
  ["вулиця михайловського", "вулиця дмитра михайловського"],
  ["вулиця шевченка", "вулиця тараса шевченка"],
  ["вулиця свідзінського", "вулиця володимира свідзінського"],
  ["провулок 1-й свідзінського", "провулок 1-й володимира свідзінського"],
  ["провулок 2-й свідзінського", "провулок 2-й володимира свідзінського"],
  ["провулок 3-й свідзінського", "провулок 3-й володимира свідзінського"],
  ["вулиця лукяновського", "вулиця бориса лукяновського"],
  ["вулиця орлика", "вулиця пилипа орлика"],
  ["вулиця бортняка", "вулиця анатолія бортняка"],
  ["вулиця шептицького", "вулиця андрія шептицького"],
  ["вулиця параджанова", "вулиця сергія параджанова"],
  ["вулиця ющенка", "вулиця академіка ющенка"],
  ["вулиця полубуткіна", "вулиця терентія полубуткіна"],
  ["вулиця івана бевза", "вулиця бевза"],
]);

/** VOE has two streets that this could be (NOT_PAIRS there). */
const DOUBTFUL = new Set(["вулиця ю. сіцінського", "провулок д. михайловського"]);

interface Key { type: string | null; words: string[]; initials: string[] }

/** VOE prints «ї» as «і» («Маріі»), so both are one letter here. */
export function keyOf(name: string): Key {
  const text = name.normalize("NFC").toLowerCase().replace(/['’ʼ‘`]/g, "").replace(/ї/g, "і");
  const initials = [...text.matchAll(/(?<![\p{L}\p{N}-])(\p{L})\./gu)].map((found) => found[1]!);
  const rest = text.replace(/(?<![\p{L}\p{N}-])\p{L}\./gu, " ");
  let type: string | null = null;
  const words = new Set<string>();
  for (const word of rest.match(/[\p{L}\p{N}-]+/gu) ?? []) {
    if (Object.hasOwn(TYPES, word)) type = TYPES[word]!;
    else words.add(word);
  }
  return { type, words: [...words].sort(), initials };
}

const joined = ({ type, words, initials }: Key) =>
  [type, ...initials.map((letter) => `${letter}.`), ...words].join(" ");

const pairKey = (name: string) => joined(keyOf(name));

/** Pairs checked by hand, the company's name → ours, and names it has two streets for. */
export interface NameFixes { pairs: ReadonlyMap<string, string>; doubtful: ReadonlySet<string> }

const VOE_FIXES: NameFixes = { pairs: SURNAME_ONLY, doubtful: DOUBTFUL };

/** Reads our streets once; the answer finds a street's id, or null when it is not certain. */
export function streetFinder(
  streets: readonly OurStreet[], fixes: NameFixes = VOE_FIXES,
): (name: string) => number | null {
  const pairs = new Map([...fixes.pairs].map(([theirs, ours]) => [pairKey(theirs), pairKey(ours)]));
  const doubtful = new Set([...fixes.doubtful].map(pairKey));
  const all = streets.map((street) => {
    const key = { ...keyOf(street.name), type: street.type };
    return { id: street.id, key, text: joined(key) };
  });
  const byText = new Map<string, number[]>();
  for (const { id, text } of all) byText.set(text, [...(byText.get(text) ?? []), id]);
  const only = (ids: readonly number[] | undefined) => (ids?.length === 1 ? ids[0]! : null);

  return (name) => {
    const key = keyOf(name);
    if (!key.words.length) return null;
    if (key.type === null) {
      // «* 1-й Аграрний»: a lane or a drive of no named type, never the street of that name.
      const words = key.words.join(" ");
      return only(all.filter((one) => one.key.type !== "вулиця" && !key.initials.length && !one.key.initials.length
        && one.key.words.join(" ") === words).map((one) => one.id));
    }
    const text = joined(key);
    if (doubtful.has(text)) return null;
    const same = byText.get(text) ?? byText.get(pairs.get(text) ?? "");
    if (same) return only(same);
    if (!key.initials.length) return null;
    // «вулиця В.Порика»: every other word of ours must be a name one of the letters stands for.
    return only(all.filter((one) => one.key.type === key.type
      && key.words.every((word) => one.key.words.includes(word))
      && one.key.words.filter((word) => !key.words.includes(word))
        .every((word) => key.initials.includes(word[0]!))).map((one) => one.id));
  };
}
