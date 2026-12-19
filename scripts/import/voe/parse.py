"""VOE's GPV text -> address rows for Вінниця and Стрижавка. Pure logic.

Вінниця city is the service area «ВМЕМ»; a few Вінниця streets also stand in «ВЦЕМ» after
«м. Вінниця». Стрижавка is in «ВЦЕМ» as «смт.Стрижавка(street,street,...)», street names only.
"""
from __future__ import annotations

from dataclasses import dataclass

from voe.cells import assign
from voe.entries import read_entries
from voe.normalize import join_lines, normalize
from voe.stryzhavka import stryzhavka_streets

CITY_AREA = "ВМЕМ"
COUNTRY_AREA = "ВЦЕМ"


@dataclass
class Row:
    area: str             # "vinnytsia" or "stryzhavka"
    subqueue: str         # "1.1".."6.2"
    street: str | None    # as VOE wrote it, ordinal first; None for a named site
    kind: str | None      # street type (entries.TYPE_OF values) or None if not written
    houses: str | None    # house list text; None: the whole street
    site: str | None = None


def _lines(blocks):
    """[(area, subqueue, cell id, text)]: every text line with its subqueue.

    A block with no label at all (a page that goes on with the cell above) takes the subqueue
    of the last line before it."""
    out, last = [], None
    for number, block in enumerate(blocks):
        found = assign(block.items)
        if found is None:
            found = [(0, last, item[1]) for item in block.items if item[0] == "text"]
        for cell, subqueue, text in found:
            if subqueue:
                out.append((block.area, subqueue, (number, cell), text))
        if found:
            last = found[-1][1]
    return out


def _runs(lines):
    """[(area, subqueue, [cell texts])]: neighbouring lines of one subqueue, cell by cell."""
    runs = []
    for area, subqueue, cell, text in lines:
        if not runs or runs[-1][:2] != (area, subqueue):
            runs.append((area, subqueue, []))
        cells = runs[-1][2]
        if not cells or cells[-1][0] != cell:
            cells.append((cell, []))
        cells[-1][1].append(text)
    return [(a, q, [join_lines(texts) for _, texts in cells]) for a, q, cells in runs]


def parse(blocks):
    """[Row] for Вінниця (streets with house lists, whole streets, named sites) and Стрижавка."""
    lines = _lines(blocks)
    rows = []
    for area, subqueue, cells in _runs(lines):
        if area not in (CITY_AREA, COUNTRY_AREA):
            continue
        entries, sites = read_entries([normalize(c) for c in cells], area == CITY_AREA)
        rows += [Row("vinnytsia", subqueue, e.name, e.kind, e.houses) for e in entries]
        if area == CITY_AREA:
            rows += [Row("vinnytsia", subqueue, None, None, None, s) for s in sites]
    country = [(q, text) for area, q, _, text in lines if area == COUNTRY_AREA]
    rows += [Row("stryzhavka", q, name, kind, None)
             for q, name, kind in stryzhavka_streets(country)]
    return rows
