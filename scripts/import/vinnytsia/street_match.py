"""Find the OSM street a VOE street name stands for. Pure logic.

VOE shortens («П.Запорожця», «Ак. Ющенка», «Хм. шосе») and often leaves the type out; OSM
spells names in full («вулиця Петра Запорожця»). For each VOE name, the OSM streets of an
allowed type are scored, and the best one wins if it is the only one at that score:
3. the same words;
2. every VOE word stands for an OSM word and every extra OSM word is a title or starts with a
   VOE initial (addresses/streets.py `explain`, as for Lviv);
1. every VOE word stands for an OSM word, whatever else OSM adds («Кропивницького» for «вулиця
   Марка Кропивницького»).
A VOE name with no type may be any type; a plain street wins a tie. VOE's «пр.» is a проспект
or a провулок. Hand fixes for names VOE and OSM write differently are in aliases.py.
"""
from addresses.streets import explain, initials_of, key_of, norm_words, short_forms_of

ANY = None
PR = {"проспект", "провулок"}


def allowed_types(kind):
    if kind is None:
        return ANY
    return PR if kind == "пр" else {kind}


def _info(name):
    words = norm_words(key_of(name)[1])
    return {"words": words, "initials": set(initials_of(name)), "short": short_forms_of(name)}


def _covers(info, osm_words):
    """Every VOE word stands for a different OSM word (equal, or prefix of a shortened one)."""
    free = list(osm_words)
    for word in sorted(info["words"], key=len, reverse=True):
        found = next((w for w in free if w == word), None)
        if found is None and word in info["short"]:
            found = next((w for w in free if w.startswith(word)), None)
        if found is None:
            return False
        free.remove(found)
    return not any(w.startswith("#") for w in free)  # «Журналістів» is not «2-й проїзд …»


def score(name, osm_key):
    """3, 2, 1 as in the module notes, 0 for no match. osm_key: key_of(OSM name)."""
    info = _info(name)
    if not info["words"]:
        return 0
    osm_words = norm_words(osm_key[1])
    if info["words"] == osm_words:
        return 3
    if explain(info, osm_words) is not None:
        return 2
    return 1 if _covers(info, osm_words) else 0


class OsmStreets:
    """The OSM street names of a town, grouped by key."""

    def __init__(self, osm_names):
        self.names = {}
        for name in osm_names:
            self.names.setdefault(key_of(name), []).append(name)

    def find(self, name, kind, alias=None):
        """The OSM key a VOE street stands for, or None if none or not sure.

        alias: an OSM name given by hand (aliases.py); used if OSM has it."""
        if alias is not None:
            return key_of(alias) if key_of(alias) in self.names else None
        types = allowed_types(kind)
        found = []
        for key in self.names:
            if types is not ANY and key[0] not in types:
                continue
            points = score(name, key)
            if points:
                found.append((points, key))
        if not found:
            return None
        best = max(p for p, _ in found)
        keys = [k for p, k in found if p == best]
        if len(keys) > 1 and types is ANY:
            keys = [k for k in keys if k[0] == "вулиця"] or keys
        return keys[0] if len(keys) == 1 else None
