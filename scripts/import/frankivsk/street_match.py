"""Which PDF streets an OSM street name stands for. Pure logic.

In this order, for the names Lviv's StreetMatcher leaves open:
1. a hand alias (aliases.py);
2. a name that differs only by added words, on either side («вулиця Ярослава Пстрака» for
   «Пстрака», «вулиця Єфремова» for «Єфремова Сергія»), if exactly one unclaimed PDF street and
   one OSM street fit each other;
3. OSM's `old_name`: the PDF still lists many renamed streets under the old name. This also adds
   to a matched street, as the PDF may split one street over both names. An old name that is
   still a street of its own, or that two streets share, is not used.
"""
from addresses.streets import StreetMatcher, key_of, norm_words
from frankivsk.aliases import ALIASES

VILLAGES = {"кр", "мк", "уг"}  # Крихівці, Микитинці, Угорники: not the city's street of that name
DISTRICT = " ОПР"  # Опришівці, a part of the city: «Ботанічна ОПР» is OSM's «Ботанічна вулиця»


def city_name(pdf_name):
    """The PDF's street name without the mark of Опришівці. КР, МК and УГ (villages) stay."""
    return pdf_name.removesuffix(DISTRICT)


def old_names(roads):
    """{OSM name: set of old names} from the roads' old_name tags."""
    found = {}
    for road in roads:
        tags = road.get("tags") or {}
        for tag in ("old_name", "old_name:uk"):
            for old in (tags.get(tag) or "").split(";"):
                if tags.get("name") and old.strip():
                    found.setdefault(tags["name"].strip(), set()).add(old.strip())
    return found


def _contained(osm_key, pdf_key):
    ours, theirs = set(norm_words(osm_key[1])), set(norm_words(pdf_key[1]))
    if osm_key[0] != pdf_key[0] or not ours or not theirs or theirs & VILLAGES:
        return False
    extra = ours ^ theirs
    numbered = any(w[0] == "#" or w[0].isdigit() for w in extra)
    return (ours < theirs or theirs < ours) and not numbered


def _by_added_words(open_names, free_keys):
    pairs = [(n, k) for n in open_names for k in free_keys if _contained(key_of(n), k)]
    names, keys = [n for n, _ in pairs], [k for _, k in pairs]
    return {n: k for n, k in pairs if names.count(n) == 1 and keys.count(k) == 1}


def match_streets(osm_names, pdf_names, renamed, live_names=()):
    """{OSM name: [PDF street keys]}, empty list if none.

    pdf_names: names as printed (after city_name); renamed: old_names(); live_names: every
    street name on the map, also those no building carries in its address."""
    pdf_keys = {key_of(n) for n in pdf_names if key_of(n)[1]}
    first = StreetMatcher(sorted(pdf_names)).match_all(sorted(osm_names))
    result = {name: [key] if key else [] for name, key in first.items()}
    for name, target in ALIASES.items():
        if name in result and not result[name] and key_of(target) in pdf_keys:
            result[name] = [key_of(target)]
    claimed = {k for keys in result.values() for k in keys}
    added = _by_added_words([n for n in result if not result[n]], pdf_keys - claimed)
    for name, key in added.items():
        result[name] = [key]

    current = {key_of(n) for n in set(osm_names) | set(live_names)}
    claimed |= set(added.values()) | current
    wanted = {}
    matcher = StreetMatcher(sorted(pdf_names))
    for name in result:
        for old, key in matcher.match_all(sorted(renamed.get(name, ()))).items():
            if key and key not in claimed and key_of(old) not in current:
                wanted.setdefault(key, set()).add(name)
    for key, names in sorted(wanted.items()):
        if len(names) == 1:
            result[min(names)].append(key)
    return result
