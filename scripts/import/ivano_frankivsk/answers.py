"""One grey address -> what to ask the company's form, and what its answers mean. Pure logic.

The form is asked «settlement,street,house» with no street type, and it also ignores the district
code the lists put after some names («Лісова ОПР»). So a name two streets of a settlement share
is not used at all. Rules: docs/lviv-frankivsk-coverage-plan.md.
"""
import re

from addresses.streets import TYPE_WORDS, key_of
from citylist.match import points, typed
from ivano_frankivsk.form import Missing
from poltava.answers import ACCEPTED
from poltava.form_match import plain_key

_CODE = re.compile(r"(.*\S)\s+(ОПР|КР|УГ|МК|Мк),?")  # Опришівці, Крихівці, Угорники, Микитинці
SUBQUEUES = tuple(f"{q}.{s}" for q in range(1, 7) for s in (1, 2))
TRIES = 2
NAMESAKES = "two streets of one name"
SEVERAL = "several subqueues"


def split_code(name):
    """(«Лісова», «ОПР») of a listed name, or (name, None)."""
    match = _CODE.fullmatch(name)
    return (match.group(1), match.group(2).upper()) if match else (name, None)


def bare(name):
    """A street name without its type word, as the form wants it."""
    return " ".join(w for w in name.split() if w.lower().rstrip(".") not in TYPE_WORDS) or name


def shares_name(key, osm_keys, listed):
    """True when the settlement has another street the form could take this one for.

    key: the grey street's OSM key; osm_keys: of all the settlement's buildings and roads;
    listed: the street names the power company's lists print for the settlement."""
    kind, words = key[0], set(plain_key(key)[1])
    for other in osm_keys:
        theirs = set(plain_key(other)[1])
        if other[0] != kind and theirs and (theirs <= words or words <= theirs):
            return True
    codes = {}
    for name in listed:
        base, code = split_code(name)
        if typed(base) not in (None, kind) and set(plain_key(key_of(base))[1]) == words:
            return True
        if points(base, key) >= 2:
            codes.setdefault(plain_key(key_of(base))[1], set()).add(code)
    return any(len(found) > 1 for found in codes.values())


def candidates(address, matched_names, former_names):
    """Up to TRIES spellings to ask, the most likely first.

    matched_names: listed names the import matched to this street; former_names: its OSM old names."""
    words = bare(address["osm"]).split()
    initial = [f"{words[0][0]}.{' '.join(words[1:])}"] if len(words) > 1 and words[0].isalpha() else []
    streets = list(matched_names) + [bare(address["osm"])] + [bare(n) for n in former_names] + initial
    return [f"{address['settlement']},{street},{address['house']}"
            for street in list(dict.fromkeys(streets))[:TRIES]]


def read_answer(asked, answer):
    """("q", "4.2") | ("not found" | "several" | "empty" | "other address", None) of Form.answer()."""
    if answer["status"] in (400, 404):  # form.judge lets only «not found» bodies through
        return "not found", None
    current = answer["body"]["current"]
    if current.get("hasQueue") == "many":
        return "several", None
    subqueue = f"{current.get('queue')}.{current.get('subQueue')}"
    if answer["status"] != 200 or current.get("hasQueue") != "yes" or subqueue not in SUBQUEUES:
        return "empty", None
    if f"адресою {asked} споживач" not in current["note"]:
        return "other address", None
    return "q", subqueue


def resolve(address, asks, answer_of, shared):
    """{"status", "subqueue", "street", "match", "asked": [[asked, підчерга or kind]]}.

    address: poltava.grey.grey_addresses() entry; asks: candidates(); answer_of: Form.answer;
    shared: shares_name() of the street. The first answer that is not «not found» decides."""
    out = {"status": None, "subqueue": None, "street": None, "match": None, "asked": []}
    if shared:
        return {**out, "status": NAMESAKES}
    for number, asked in enumerate(asks):
        try:
            answer = answer_of(asked)
        except Missing:
            return {**out, "status": "not asked"}
        kind, subqueue = read_answer(asked, answer)
        out["asked"].append([asked, subqueue or kind])
        if kind == "not found":
            continue
        if kind == "q":
            return {**out, "status": ACCEPTED, "subqueue": subqueue, "street": asked.split(",")[1],
                    "match": "first spelling" if number == 0 else "second spelling"}
        statuses = {"several": SEVERAL, "empty": "no subqueue given",
                    "other address": "answer for another address"}
        return {**out, "status": statuses[kind]}
    return {**out, "status": "not found"}
