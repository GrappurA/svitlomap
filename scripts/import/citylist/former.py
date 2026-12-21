"""What OSM records streets were called before (old_name on roads). Pure logic."""
import re

from addresses.streets import key_of
from citylist.settlements import settlement_of

_CYRILLIC = re.compile(r"[а-яіїєґ]", re.I)


def former_names(roads, boundaries):
    """{settlement: {OSM key of the current name: {former names}}}.

    A former name that a road of the settlement still carries is that road's, and is left out."""
    out, current = {}, {}
    for road in roads:
        tags = road.get("tags") or {}
        name = tags.get("name") or ""
        old = [part.strip()
               for tag, value in tags.items()
               if tag == "old_name" or tag == "old_name:uk" or re.fullmatch(r"old_name:\d+", tag)
               for part in value.split(";")
               if _CYRILLIC.search(part)]
        if not key_of(name)[1]:
            continue
        places = {settlement_of({}, (p["lon"], p["lat"]), boundaries)
                  for p in road.get("geometry") or [] if p}
        for place in places - {None}:
            current.setdefault(place, set()).add(key_of(name))
            if old:
                out.setdefault(place, {}).setdefault(key_of(name), set()).update(old)
    for place, streets in out.items():
        for key, names in streets.items():
            streets[key] = {n for n in names if key_of(n) not in current[place]}
    return out
