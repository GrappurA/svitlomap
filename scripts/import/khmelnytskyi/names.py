"""HOE's street names and house forms -> what the shared matching (citylist/) reads. Pure logic.

Names: the type is written in full («пр.» is a проспект, HOE writes «пров.» for a провулок), and
«вул.» is dropped before a name that carries its own type («вул. Львівське шосе»), and an ordinal
written last goes first («проїзд Кришталевий 3-й»).
Houses: «3 корп.1» is corpus 1 of house 3, the form «3/1» that OSM's «3 к1» also matches.
Entrances («п.», «під.») and «буд.» are parts of the address before them.
"""
import re

from vinnytsia.seed import display_name

_TYPES = [("вул.", "вулиця "), ("пров.", "провулок "), ("пр.", "проспект "), ("бул.", "бульвар "),
          ("пл.", "площа ")]
_OWN_TYPE = re.compile(r"(?<!\w)(шосе|проїзд|провулок|проспект|площа|бульвар|тупик|узвіз)(?!\w)")
_CORPUS = re.compile(r"(.+?)\s*,?\s*(?:(?:корп|кор|к)\.\s*|(?<=\s)К)(\d+)")
_ORDINAL_LAST = re.compile(r"(вулиця|провулок|проїзд) (.+) (\d+-(?:й|а|я|ий|ій|га|тя|та))")
_PART = re.compile(r"(.+?)\s+(?:п|під|буд)\.\s*\d+")


def street_name(listed):
    name = " ".join(listed.split()).replace("шоссе", "шосе")
    for short, full in _TYPES:
        if name.startswith(short):
            name = " ".join((full + name[len(short):]).split())
            break
    name = _ORDINAL_LAST.sub(r"\1 \3 \2", name)
    rest = name.removeprefix("вулиця ")
    return rest if rest != name and _OWN_TYPE.search(rest.lower()) else name


def house_text(house):
    """One house as citylist/houses.py reads it (it splits on commas, so none are left)."""
    match = _PART.fullmatch(house)
    if match:
        return match.group(1)
    match = _CORPUS.fullmatch(house)
    if match:
        base, corpus = match.group(1), match.group(2)
        # «3/2В кор.1»: a house key holds one «/», so the corpus of such a house is the house.
        return base if "/" in base else f"{base}/{corpus}"
    return house


def listed_display(name):
    """A listed street with no OSM street, in the other streets' style («Мирний пров. 1-й»)."""
    return display_name(name).replace("бульв.", "бульвар")
