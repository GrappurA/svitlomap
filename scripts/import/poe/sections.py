"""Table cells -> rows with their підчерга, for the Полтава branches only. Pure logic.

Headings are rows with an empty number: «Перша черга ІІ підчерга», then a branch («Полтавська
об'єднана філія»: Полтава city; «Полтавська дільниця РЕМ»: the villages around it).
"""
from __future__ import annotations

import re
from dataclasses import dataclass

QUEUES = {"Перша": 1, "Друга": 2, "Третя": 3, "Четверта": 4, "П'ята": 5, "Шоста": 6}
_SUBQUEUE = re.compile(r"^(\S+)\s+черга\s+([ІI]{1,2})\s+підчерга$")
_BRANCH = re.compile(r"філі[яї]|дільниця")
CITY, VILLAGES = "city", "villages"


@dataclass
class Row:
    page: int
    number: str
    subqueue: str  # "1.1".."6.2"
    branch: str    # CITY or VILLAGES
    lines: list


def branch_of(heading):
    """CITY, VILLAGES or None (another part of the oblast) for a branch heading."""
    if heading.startswith("Полтавська об'єднана філія"):
        return CITY
    if heading.startswith("Полтавська дільниця РЕМ"):
        return VILLAGES
    return None


def subqueue_of(heading):
    found = _SUBQUEUE.match(heading)
    if not found:
        return None
    return f"{QUEUES[found.group(1)]}.{len(found.group(2))}"


def rows(cells):
    """(rows of the two Полтава branches, all subqueue headings seen)."""
    out, seen, subqueue, branch = [], [], None, None
    goes_on = False
    for cell in cells:
        if goes_on:  # the rest of a row cut by the page end
            if out and branch:
                out[-1].lines = out[-1].lines + cell.lines
            goes_on = cell.cut
            continue
        heading = " ".join(cell.lines).replace("’", "'") if not cell.number else ""
        if heading and "черга" in heading and len(heading) < 60:
            if found := subqueue_of(heading):
                subqueue = found
                seen.append(found)
            branch = None
        elif heading and _BRANCH.search(heading):
            branch = branch_of(heading)
        elif branch and subqueue and cell.lines:
            out.append(Row(cell.page, cell.number, subqueue, branch, list(cell.lines)))
        goes_on = cell.cut
    return out, seen
