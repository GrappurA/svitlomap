"""Match OSM street names to LOE streets. Pure logic.

A street is (type, words) from street_key. LOE writes the type whenever a name is not a plain
street ("Свободи. просп."), so types must agree. One exception: an OSM avenue or square may take
an LOE name printed without any type, if OSM has no plain street that wants the same LOE name
(LOE prints "Петрушевича Є." for the square).

OSM usually spells out what LOE shortens: "вулиця Гетьмана Івана Мазепи" for "Мазепи І. гетьм.".
- Every LOE word must stand for an OSM word: equal, or, for a word LOE shortens with a dot
  ("акад.", "гетьм."), its prefix. A title LOE adds may be missing in OSM.
- Every extra OSM word must be a title or start with an LOE initial, so "Старої Липи" never
  becomes "Липи Ю." and "Романа Шухевича" never becomes "Шухевича В.".
- A second pass lets LOE names without initials take OSM first names, but only names already
  seen standing for an initial in the first pass ("Мирона Кордуби" for "Кордуби"); words such
  as "Бічна" or "Соснова" never qualify.
A name still unmatched may be given an LOE street by hand (aliases.py).
Ordinals are compared by number ("4-та Білогорська" is "Білогорська четверта").
"""
import re

from common.address_key import TYPE_WORDS, street_key

TITLES = {
    "генерала", "гетьмана", "академіка", "професора", "митрополита", "полковника", "сотника",
    "єпископа", "святого", "святої", "князя", "кардинала", "отця", "патріарха",
}
PARTICLES = {"де", "да", "фон", "ван"}
_ORDINAL_STEMS = ["перш", "друг", "трет", "четверт", "п'ят", "шост", "сьом", "восьм", "дев'ят",
                  "десят"]
_ORDINAL_WORD = re.compile(r"(" + "|".join(_ORDINAL_STEMS) + r")(а|ий|я|ій)")
_ORDINAL_NUMBER = re.compile(r"(\d+)-(й|а|я|ша|га|тя|та|ма|ий|ій)")


def key_of(name):
    kind, words = street_key(name)
    return kind, tuple(words)


def _norm(word):
    match = _ORDINAL_WORD.fullmatch(word)
    if match:
        return "#" + str(_ORDINAL_STEMS.index(match.group(1)) + 1)
    match = _ORDINAL_NUMBER.fullmatch(word)
    return "#" + match.group(1) if match else word


def norm_words(words):
    return tuple(sorted(_norm(w) for w in words if w not in PARTICLES))


def initials_of(name):
    """Single letters in an LOE name, such as "т" in "Шевченка Т."."""
    return [w for w in re.findall(r"[^\W\d_]+", name.lower()) if len(w) == 1]


def short_forms_of(name):
    """Words LOE shortened with a dot, such as "акад" in "Сахарова А. акад."."""
    return {w for w in re.findall(r"([^\W\d_]{2,})\.", name.lower()) if w not in TYPE_WORDS}


def has_type_word(name):
    return any(w in TYPE_WORDS for w in re.findall(r"[\w'-]+", name.lower()))


def _is_title(word, short_forms):
    return word in TITLES or (word in short_forms and any(t.startswith(word) for t in TITLES))


def explain(loe, osm_words, first_names=None):
    """Words that stood for an initial if the LOE street accounts for every OSM word, else None.

    loe: dict with "words", "initials", "short". first_names: allowed unexplained first names.
    """
    free = list(osm_words)
    for loe_word in sorted(loe["words"], key=len, reverse=True):
        found = next((w for w in free if w == loe_word), None)
        if found is None and loe_word in loe["short"]:
            found = next((w for w in free if w.startswith(loe_word)), None)
        if found is not None:
            free.remove(found)
        elif not _is_title(loe_word, loe["short"]):
            return None
    unused, used, named = list(loe["initials"]), [], []
    for word in free:
        if word in TITLES:
            continue
        initial = next((i for i in unused if word.startswith(i)), None)
        if initial is not None:
            unused.remove(initial)
            used.append(word)
        elif first_names is not None and word in first_names:
            named.append(word)
        else:
            return None
    if named and loe["initials"] and not used:
        return None  # "Романа" may not replace the initial "В."
    return used


class StreetMatcher:
    """Finds the one LOE street an OSM name refers to, or None when unsure."""

    def __init__(self, loe_names):
        """loe_names: iterable of LOE street names as printed."""
        self._loe = {}
        for name in loe_names:
            key = key_of(name)
            if not key[1]:
                continue
            info = self._loe.setdefault(key, {
                "words": norm_words(key[1]), "initials": set(), "short": set(), "typed": False})
            info["initials"].update(initials_of(name))
            info["short"].update(short_forms_of(name))
            info["typed"] = info["typed"] or has_type_word(name)
        self._by_type = {}
        for key in self._loe:
            self._by_type.setdefault(key[0], []).append(key)

    def _find(self, kind, words, first_names=None, untyped_only=False):
        """(LOE key, words that stood for initials) or (None, [])."""
        words = norm_words(words)
        found = []
        for key in self._by_type.get(kind, []):
            loe = self._loe[key]
            if untyped_only and loe["typed"]:
                continue
            if loe["words"] == words:
                return key, []
            used = explain(loe, words, first_names)
            if used is not None:
                found.append((len(loe["words"]), key, used))
        best = max((f[0] for f in found), default=0)
        found = [f for f in found if f[0] == best]
        return (found[0][1], found[0][2]) if len(found) == 1 else (None, [])

    def match_all(self, osm_names, aliases=None):
        """{OSM name: LOE key or None} for every name.

        aliases: {OSM name: LOE name as printed}, used only where nothing else matched.
        """
        keys = {name: key_of(name) for name in osm_names}
        result, first_names = {}, set()
        for name, (kind, words) in keys.items():
            result[name], used = self._find(kind, words) if words else (None, [])
            first_names.update(used)
        for name, (kind, words) in keys.items():
            if result[name] is None and words:
                result[name] = self._find(kind, words, first_names)[0]
        plain = {key for name, key in result.items() if key and keys[name][0] == "вулиця"}
        for name, (kind, words) in keys.items():
            if result[name] or not words or kind == "вулиця":
                continue
            other = self._find("вулиця", words, untyped_only=True)[0]
            if other and other not in plain:
                result[name] = other
        for name, loe_name in (aliases or {}).items():
            key = key_of(loe_name)
            if key not in self._loe:
                raise ValueError(f"alias for {name!r}: LOE has no street {loe_name!r}")
            if name in result and result[name] is None:
                result[name] = key
        return result
