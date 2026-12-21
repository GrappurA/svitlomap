"""Rows -> the list: houses, ranges, whole streets, whole settlements, unread pieces. Pure logic."""
from __future__ import annotations

from collections import defaultdict

from common.address_key import house_key
from poe.entries import Reader
from poe.houses import out_of_line, read_range, slash_twin
from poe.names import Spellings
from poe.normalize import join_lines, normalize
from poe.sections import CITY
from poe.settlements import DOUBT, split

POLTAVA = "Полтава"


def read_row(row):
    """([(settlement, entries)], [settlements named with no streets], [(settlement, reason, text)])."""
    streets, bare, unread = [], [], []
    text = normalize(join_lines(row.lines))
    default = POLTAVA if row.branch == CITY else None
    for settlement, part in split(text, default, row.branch != CITY):
        if settlement == DOUBT:
            unread.append((None, "settlement not certain", part))
            continue
        reader = Reader().read(part)
        if settlement is None:
            continue  # firms before the first village
        if row.branch == CITY and "вул" not in text and "м." not in text and "Полтава" not in text \
                and all(e.whole for e in reader.entries):
            continue  # a row that only names a firm
        if not reader.entries and not reader.unread and settlement != POLTAVA:
            bare.append(settlement)
        if reader.entries:
            streets.append((settlement, reader.entries))
        unread += [(settlement, reason, piece) for reason, piece in reader.unread]
    return streets, bare, unread


class Builder:
    def __init__(self):
        self.houses, self.ranges, self.whole, self.settlements = {}, {}, {}, {}
        self.unread, self.pending = [], []

    def add_row(self, row):
        streets, bare, unread = read_row(row)
        self.unread += [self._piece(row, *piece) for piece in unread]
        for name in bare:
            item = {"settlement": name, "subqueue": row.subqueue}
            self._put(self.settlements, (name, row.subqueue), item, row.page)
        for settlement, entries in streets:
            self.pending += [(row, settlement, entry) for entry in entries]

    @staticmethod
    def _piece(row, settlement, reason, text):
        return {"subqueue": row.subqueue, "page": row.page, "row": row.number,
                "settlement": settlement, "reason": reason, "text": text}

    @staticmethod
    def _put(table, key, item, page):
        pages = table.setdefault(key, {**item, "pages": []})["pages"]
        if page not in pages:
            pages.append(page)

    def finish(self):
        """Second pass: ranges are checked against every list of the same street."""
        names = defaultdict(set)
        for _, settlement, entry in self.pending:
            names[settlement].add(entry.name)
        spellings = {s: Spellings(n) for s, n in names.items()}
        listed = defaultdict(set)
        for _, settlement, entry in self.pending:
            listed[settlement, spellings[settlement].key(entry.name)] |= {
                house_key(h) for h in entry.houses}
        for row, settlement, entry in self.pending:
            known = listed[settlement, spellings[settlement].key(entry.name)]
            self._add_entry(row, settlement, entry, known)
        return spellings

    def _add_entry(self, row, settlement, entry, known):
        street = {"settlement": settlement, "type": entry.kind, "street": entry.name}
        if entry.from_run:
            street["type_from_run"] = True
        if entry.old_name:
            street["old_name"] = entry.old_name
        if row.branch == CITY and settlement != POLTAVA:
            # «с.Щербані вул. …, Європейська,233»: the row slides back to city streets unsaid
            street["settlement_doubt"] = True
        base = (settlement, entry.kind, entry.name, row.subqueue)
        if entry.whole:
            self._put(self.whole, base, {**street, "subqueue": row.subqueue}, row.page)
        glued = out_of_line(entry.houses)
        for house in entry.houses:
            if house in glued:
                self.unread.append(self._piece(row, settlement, "number looks glued",
                                               f"{entry.name}: {house}"))
                continue
            key = house_key(house)
            self._put(self.houses, (*base, key),
                      {**street, "house": key, "subqueue": row.subqueue}, row.page)
        for text in entry.ranges:
            ends = read_range(text)
            if ends is None or slash_twin(*ends, known):
                self.unread.append(self._piece(row, settlement, "dash is not a range",
                                               f"{entry.name}: {text}"))
                continue
            self._put(self.ranges, (*base, *ends),
                      {**street, "from": ends[0], "to": ends[1], "sides": "unknown",
                       "subqueue": row.subqueue}, row.page)
