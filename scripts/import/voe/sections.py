"""Cut the text of VOE's GPV PDF into blocks of lines. Pure logic.

The PDF is a table printed as free text: a subqueue column ("1.1") whose label sits in the
middle of its cell, and a text column. A block is a run of lines no cell crosses: it ends at a
page break, at a «N N черга» heading and at a service area («СО "ВМЕМ"»).

Each line becomes an item: ("text", text, label or None) when it carries text, the label being a
subqueue printed at its start; ("label", subqueue) when the line is a label alone.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

LABEL = re.compile(r"^([1-6]\.[12])(?:\s+(.*))?$")
HEADING = re.compile(r"^([1-6]) \1 черга$")
AREA = re.compile(r'^СО\s+"(.+)"$')
PAGE = re.compile(r"^\d{1,3}$")
SKIP = {"Назва населених пунктів, вулиць", "Графік погодинного відключення електроенергії",
        "по Вінницькій області"}


@dataclass
class Block:
    area: str          # service area, e.g. "ВМЕМ"
    page: int
    queue: str | None  # the «N черга» the block is under, "1".."6"
    items: list = field(default_factory=list)


def _is_title(line):
    return line in SKIP or line.startswith("(з 1 жовтня")


def blocks(text):
    """[Block] in reading order; lines before the first service area are dropped."""
    out, area, page, queue, current = [], None, 1, None, None

    def close():
        nonlocal current
        if current is not None and current.items:
            out.append(current)
        current = None

    for raw in text.splitlines():
        line = " ".join(raw.split())
        if not line or _is_title(line):
            continue
        if PAGE.fullmatch(line):
            close()
            page = int(line)
            continue
        if found := AREA.match(line):
            close()
            area, queue = found.group(1), None
            continue
        if found := HEADING.match(line):
            close()
            queue = found.group(1)
            continue
        if area is None:
            continue
        if current is None:
            current = Block(area, page, queue)
        found = LABEL.match(line)
        if found and found.group(2):
            current.items.append(("text", found.group(2), found.group(1)))
        elif found:
            current.items.append(("label", found.group(1)))
        else:
            current.items.append(("text", line, None))
    close()
    return out
