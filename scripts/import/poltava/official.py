"""The company's own street names for Полтава city, used to settle what the list leaves open.

data/poltava/lookup/streets.json is one answer of the address form on poe.pl.ua (1,045 streets with
their types, no addresses and no підчерги). Pure logic.
"""
import re

from addresses.streets import key_of, norm_words
from vinnytsia.street_match import score

_TYPES = {"бул": "бульвар", "вул": "вулиця", "пров": "провулок", "просп": "проспект"}
_LATIN = str.maketrans("iIaAeEoOcCpPxX", "іІаАеЕоОсСрРхХ")


def full_name(name):
    """«бул. Боровиковського» -> «бульвар Боровиковського»; Latin look-alikes made Cyrillic, ` an apostrophe."""
    name = " ".join(name.translate(_LATIN).replace("`", "'").split())
    return re.sub(r"^(бул|вул|пров|просп)\.\s*", lambda m: _TYPES[m.group(1)] + " ", name)


def official_streets(answer):
    """{street key: (instance id, full name)}."""
    return {key_of(full_name(i["instance_name"])): (i["instance_id"], full_name(i["instance_name"]))
            for i in answer}


def fits(name, streets):
    """Keys of the streets that `name` (no type) fits best, of any type. streets: street keys."""
    words = norm_words(key_of(name)[1])
    letter = max(words, key=len)[0] if words else None
    # scoring is slow: every listed word must start a street's word, so most streets drop out here
    near = streets if letter in (None, "#") else \
        [key for key in streets if any(w[0] == letter for w in norm_words(key[1]) if w)]
    scores = {key: score(name, key) for key in near}
    best = max(scores.values(), default=0)
    return [key for key, points in scores.items() if points == best and best]


def settle_type(kind, from_run, name, streets):
    """The type of a listed street, or None when it could be two streets.

    A printed type stays. A type taken over from a run stays when such a street exists; if not, or
    with no type at all, the only official street of that name gives it."""
    if kind and not from_run:
        return kind
    kinds = {key[0] for key in fits(name, streets)}
    if kind and (kind in kinds or not kinds):
        return kind
    return kinds.pop() if len(kinds) == 1 else None
