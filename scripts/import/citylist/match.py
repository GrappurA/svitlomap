"""Whether a listed street name stands for an OSM one. Pure logic.

Scores are Вінниця's (vinnytsia/street_match.py), with two limits, since a wrong street colours
wrongly: a name with initials never takes an OSM street whose extra words the initials do not
explain («М.Коцюбинського» is not «Юрія Коцюбинського»), and a «Бічна» is never taken by a
name that lacks the word.
"""
import re

from addresses.streets import TYPE_WORDS, initials_of, key_of
from vinnytsia.street_match import score

SIDE = "бічна"


def clean(name):
    """The listed name without «ім.» and a nickname in quotes, which OSM leaves out."""
    name = re.sub(r'["«“][^"»”]*["»”]', " ", name)
    return " ".join(re.sub(r"(?<![\w])ім(\.|ені(?![\w]))", " ", name).split())


def typed(name):
    """The street type the list itself prints, or None."""
    words = re.findall(r"[\w'-]+", name.lower())
    return next((TYPE_WORDS[w] for w in words if w in TYPE_WORDS), None)


def points(name, key):
    """3, 2 or 1 as in the module notes, 0 for no match. key: key_of(OSM name)."""
    name = clean(name)
    kind = typed(name)
    if kind is not None and key[0] != kind:
        return 0
    number = re.search(r"(?<![\w-])\d+$", name)
    if number and number.group() not in key[1]:
        return 0  # «Галицька 1» is not plainly «Галицька»
    found = score(name, key)
    if found == 1 and initials_of(name):
        return 0
    if found < 3 and SIDE in key[1] and SIDE not in name.lower():
        return 0
    return found
