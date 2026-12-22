"""list.json -> rows for citylist, one settlement at a time. Pure logic.

The list prints a type for some streets only, and in places its settlement column has slid
(`settlement_doubt`). Both are settled by which streets exist, never by likelihood:
- no type: the only street of that name gives it (official.settle_type); two such streets, and the
  entry is ambiguous;
- doubtful settlement: a street that exists in only one of the village and Полтава is that one's.
  One that exists in both goes where its block (same heading, same підчерга) goes, if every such
  telling street of the block points one way.
Ambiguous entries colour nothing, and are kept apart: they also cast doubt on a whole street of
that name under another підчерга (whole.py).
"""
from collections import defaultdict
from dataclasses import dataclass

from poltava.official import fits, settle_type

PARTS = ("houses", "ranges", "whole_streets")


@dataclass(frozen=True)
class Row:
    settlement: str
    street: str     # with its type in front, when known
    houses: str     # one house, or "" for the street without numbers
    subqueue: str


class Settler:
    """known: {settlement: street keys that exist there}."""

    def __init__(self, known, main, merged):
        self.known, self.main, self.merged, self._fits = known, main, merged, {}
        self.blocks = defaultdict(set)

    def _found(self, place, kind, name):
        slot = place, name
        if slot not in self._fits:
            self._fits[slot] = fits(name, self.known.get(place, ()))
        return [key for key in self._fits[slot] if kind in (None, key[0])]

    def _homes(self, item):
        kind = None if item.get("type_from_run") else item["type"]
        return [p for p in (item["settlement"], self.main) if self._found(p, kind, item["street"])]

    def read_blocks(self, items):
        """Which way the doubtful blocks point: {(settlement, підчерга): {place}}."""
        for item in items:
            if item.get("settlement_doubt") and item["settlement"] not in (self.main, *self.merged):
                homes = self._homes(item)
                if len(homes) == 1:
                    self.blocks[item["settlement"], item["subqueue"]].add(homes[0])

    def place(self, item):
        """The settlement of one entry, or None when it could be two or neither."""
        if item["settlement"] in self.merged:
            return self.merged[item["settlement"]]
        if not item.get("settlement_doubt") or item["settlement"] == self.main:
            return item["settlement"]
        homes = self._homes(item)
        if len(homes) == 2:
            homes = list(self.blocks[item["settlement"], item["subqueue"]])
        return homes[0] if len(homes) == 1 else None

    def street(self, place, item):
        """(name with its type or as printed, ambiguous)."""
        kind, name = item["type"], item["street"]
        candidates = self._found(place, None, name)
        kind = settle_type(kind, item.get("type_from_run"), name, candidates)
        if kind:
            return f"{kind} {name}", False
        return name, len({key[0] for key in candidates}) > 1


def _houses(part, item):
    if part == "houses":
        return [item["house"]]
    return [item["from"], item["to"]] if part == "ranges" else [""]  # a range: its two ends only


def corrected(data, spelling, merged):
    """{part: entries} with the misspelled street names put right."""
    return {part: [{**item, "street": spelling.get(
        (merged.get(item["settlement"], item["settlement"]), item["street"]), item["street"])}
        for item in data[part]] for part in PARTS}


def rows_of(data, known, main, merged=None, spelling=None):
    """([Row], [Row] ambiguous). merged: {listed settlement: the one it is part of};
    spelling: aliases.SPELLING. An entry with two possible settlements is ambiguous in both."""
    data = corrected(data, spelling or {}, merged or {})
    settler, rows, doubts = Settler(known, main, merged or {}), [], []
    settler.read_blocks(item for part in PARTS for item in data[part])
    for part in PARTS:
        for item in data[part]:
            place = settler.place(item)
            for own in [place] if place else [item["settlement"], main]:
                if own not in known:
                    continue
                name, ambiguous = settler.street(own, item)
                into = doubts if ambiguous or not place else rows
                into.extend(Row(own, name, h, item["subqueue"]) for h in _houses(part, item))
    return rows, doubts


def whole_village_rows(data, rows, doubts, names, main):
    """Rows for villages listed by name alone, under one підчерга and nowhere else.

    names: {settlement: OSM street names}. Each street of the village becomes a whole street."""
    under = defaultdict(set)
    for item in data["whole_settlements"]:
        under[item["settlement"]].add(item["subqueue"])
    for row in [*rows, *doubts]:
        under[row.settlement].add(row.subqueue)
    out = []
    for item in data["whole_settlements"]:
        place = item["settlement"]
        if place in names and place != main and len(under[place]) == 1:
            out += [Row(place, name, "", item["subqueue"]) for name in sorted(names[place])]
    return out
