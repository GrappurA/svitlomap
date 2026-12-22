"""One grey address + what the form answered -> a підчерга, or the reason it stays grey. Pure logic.

The form is read through two callables, so the runner (which asks) and the import (which only reads
the cache) judge the same way.
"""
import re

from poltava.form_match import find_street, house_entries

SEVERAL = "декілька підключень"
ACCEPTED = "accepted"
_SCHEDULE = re.compile(r"ГПВ \(черга (\d)-(\d)\)")  # «Залучено до …, ГПВ (черга 3-2)»


def read_answer(raw):
    """("q", "3.1") | ("several", None) | ("empty", None) of one disconnection answer."""
    item = raw[0] if raw else {}
    if SEVERAL in (item.get("fn_accident_message") or ""):
        return "several", None
    group, number = item.get("gp_qnum_1") or "", item.get("gp_qnum_2") or ""
    if not (group and group in "123456" and number in ("1", "2")):
        return "empty", None
    subqueue = f"{group}.{number}"
    named = {f"{a}.{b}" for a, b in _SCHEDULE.findall(item.get("gav_message") or "")}
    return ("q", subqueue) if named <= {subqueue} else ("contradiction", None)


def resolve(address, index, houses_of, answer_of):
    """{"status", "subqueue", "street", "match", "asked": [[form house name, підчерга or kind]]}.

    address: grey.grey_addresses() entry; index: form_match.street_index() of its settlement or None;
    houses_of(street id) -> house list; answer_of(street id, house name) -> raw answer."""
    out = {"status": None, "subqueue": None, "street": None, "match": None, "asked": []}
    if index is None:
        return {**out, "status": "settlement not in form"}
    street, how = find_street(index, address["tiers"], address["rivals"])
    if street is None:
        return {**out, "status": how}
    out["street"], out["match"] = street[1], how
    names = house_entries(houses_of(street[0]), address["house"])
    if not names:
        return {**out, "status": "house not in form"}
    found = set()
    for name in names:
        kind, subqueue = read_answer(answer_of(street[0], name))
        out["asked"].append([name, subqueue or kind])
        if kind == "several":  # no other spelling of the house can undo this
            return {**out, "status": "several connections"}
        if kind == "contradiction":
            return {**out, "status": "answer contradicts itself"}
        if subqueue:
            found.add(subqueue)
    if len(found) == 1:
        return {**out, "status": ACCEPTED, "subqueue": next(iter(found))}
    return {**out, "status": "spellings disagree" if found else "no subqueue given"}
