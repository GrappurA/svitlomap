"""Exact matching of an OSM address to the street and house names of the company's form. Pure logic.

Same street: same type and the same name words, apart from how they are written (apostrophes,
quotes, ґ/г, hyphens); or the form cuts a first name to its initial («П.Мирного») and no other OSM
street of the settlement fits that. Only one street of the form may fit. Same house: the same house key; «18 к1» is «18/1», never «18».
Nothing looser: docs/poltava-form-plan.md.
"""
import re

from addresses.houses import key_of as house_of, osm_house_keys
from addresses.streets import initials_of, key_of
from citylist.houses import _KORPUS
from citylist.match import points
from poltava.official import full_name


def house_of_name(name):
    """The house key of one form entry, or None («102G», «БН» and the like)."""
    match = _KORPUS.fullmatch(name)
    if match:
        base = house_of(match.group(1))
        return f"{base}/{match.group(2)}" if base else None
    return house_of(name.strip())


def osm_keys_of(number):
    """House keys an OSM addr:housenumber asks for."""
    if _KORPUS.fullmatch(number):
        key = house_of_name(number)
        return [key] if key else []
    return osm_house_keys(number)


def plain_key(key):
    """A street key without the differences of writing alone."""
    kind, words = key
    out = []
    for word in words:
        word = re.sub(r"['’ʼ‘`\"«»“”]", "", word).replace("ґ", "г")
        out += [word] if re.search(r"\d", word) else word.split("-")
    return kind, tuple(sorted(w for w in out if w))


def street_index(answer):
    """{plain street key: [(instance id, full name)]} of the form's street list of one settlement."""
    out = {}
    for item in answer:
        name = full_name(item["instance_name"])
        out.setdefault(plain_key(key_of(name)), []).append((item["instance_id"], name))
    return out


def _by_initials(index, keys, rivals):
    """Form streets with initials that stand for one of `keys` and for no rival street."""
    return {(number, name) for entries in index.values() for number, name in entries
            if initials_of(name)
            and any(points(name, key) == 2 for key in keys)
            and not any(points(name, rival) >= 2 for rival in rivals)}


def find_street(index, tiers, rivals):
    """((id, name), "same name" | "initial") or (None, reason).

    tiers: lists of OSM street keys, the building's own spelling first, former names last;
    rivals: keys of the settlement's other OSM streets."""
    tiers = [[(kind, tuple(words)) for kind, words in keys] for keys in tiers]
    rivals = [(kind, tuple(words)) for kind, words in rivals]
    for keys in tiers:
        found = {entry for key in keys for entry in index.get(plain_key(key), ())}
        how = "same name"
        if not found:
            found, how = _by_initials(index, keys, rivals), "initial"
        if len(found) == 1:
            return next(iter(found)), how
        if found:
            return None, "several form streets"
    return None, "street not in form"


def house_entries(houses, key):
    """The names, as the form prints them, of one house in a street's house list."""
    return sorted({i["instance_name"] for i in houses if house_of_name(i["instance_name"]) == key})
