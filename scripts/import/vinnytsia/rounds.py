"""Join the rounds of VOE answers into one answer per address, and hold back the doubtful ones. Pure logic.

A later round wins. Round 1 (21-22.12.2026) is doubtful in four cases, found by asking again
(docs/vinnytsia-more-answers-plan.md, «Result of the whole round 3» and «Fault found after the build»):
- 5.1 and 4.2: some of these houses had another підчерга, or none shown, a few days later;
- an answer given during an emergency outage;
- a street where rounds 1 and 2 have no підчерга in common;
- a підчерга that another house of the same street had in round 1 and lost in a later round.
Such an answer is held back until a later round answers for the very same address.
"""
from collections import defaultdict, namedtuple

from vinnytsia.names_check import address

MOVED = {"5.1", "4.2"}

Joined = namedtuple("Joined", "kept held")  # {address: row}, {address: (row, reason)}


def queues(row):
    return set(row["queue"].replace(";", ",").split(","))


def _by_street(rows):
    found = defaultdict(set)
    for (_, street, _), row in rows.items():
        found[street] |= queues(row)
    return found


def disputed_streets(first, second):
    one, two = _by_street(first), _by_street(second)
    return {street for street in one if street in two and not one[street] & two[street]}


def lost_groups(first, newest):
    """{street: the підчерги that some house there had in round 1 and no longer has}."""
    lost = defaultdict(set)
    for asked in set(first) & set(newest):
        lost[asked[1]] |= queues(first[asked]) - queues(newest[asked])
    return lost


def doubt(row, disputed, lost):
    """Why a round 1 answer cannot be used on its own, or None."""
    if queues(row) & MOVED:
        return "5.1 or 4.2"
    if row["status"] != "outage":
        return "emergency outage"
    if row["street"] in disputed:
        return "rounds disagree on the street"
    if queues(row) & lost.get(row["street"], set()):
        return "another house of the street lost this group"
    return None


def join(live, first, *later):
    """live: the live answers (all of round 1), which keep their own підчерга. Each argument: checked rows."""
    live, first, *later = ({address(r): r for r in rows} for rows in (live, first, *later))
    disputed = disputed_streets(first, later[0]) if later else set()
    newest = {a: row for rows in later for a, row in rows.items()}
    lost = lost_groups(first, newest)
    kept, held = {}, {}
    for asked, row in {**first, **live}.items():
        if asked in newest:
            continue
        # a live row may have lost its emergency status by hand, so round 1's own row is asked too
        reason = doubt(row, disputed, lost) or (asked in first and doubt(first[asked], disputed, lost)) or None
        if reason:
            held[asked] = (row, reason)
        else:
            kept[asked] = row
    return Joined({**kept, **newest}, held)
