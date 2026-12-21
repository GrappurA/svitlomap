"""Полтаваобленерго's PDF -> table cells. Reads the file, keeps no meaning.

The PDF is a printed Excel sheet: a narrow column with the row number and a wide column with the
text, every row boxed. Letters are given to a box and a column by their centre, so a row number
printed level with the middle of its row never lands inside the text. A row that runs on to the
next page has no border under it: its box ends where the sheet's side border ends, and it is `cut`.
"""
from __future__ import annotations

import os
from concurrent.futures import ProcessPoolExecutor
from dataclasses import asdict, dataclass

SAME = 2.5        # points: two border pieces this close are one border
NUMBER_X = 27.5   # the border between the two columns, on every page that has it


@dataclass
class Cell:
    page: int
    number: str       # the number column, "" when empty
    lines: list       # the text column, line by line
    cut: bool = False  # goes on in the first box of the next page


def boxes(rects, width):
    """[(top, bottom, cut)] of the rows of one page, from its filled rectangles."""
    ys = []
    for top in sorted(r["top"] for r in rects
                      if r["bottom"] - r["top"] < 2 and r["x1"] - r["x0"] > width * 0.6):
        if not ys or top - ys[-1] > SAME:
            ys.append(top)
    sides = [r for r in rects if r["x1"] - r["x0"] < 2 and r["bottom"] - r["top"] > 5]
    out = [(a, b, False) for a, b in zip(ys, ys[1:])]
    if sides:
        first, last = min(r["top"] for r in sides), max(r["bottom"] for r in sides)
        if not ys:
            return [(first, last, True)]
        if ys[0] - first > 5:
            out.insert(0, (first, ys[0], False))
        if last - ys[-1] > 5:
            out.append((ys[-1], last, True))
    return out


def has_columns(rects, top, bottom):
    """Whether the border between the two columns runs through this row (not in headings)."""
    middle = (top + bottom) / 2
    return any(r["x1"] - r["x0"] < 2 and abs(r["x0"] - NUMBER_X) < 2
               and r["top"] <= middle <= r["bottom"] for r in rects)


def _text(page, inside):
    part = page.filter(lambda o: o["object_type"] == "char"
                       and inside((o["x0"] + o["x1"]) / 2, (o["top"] + o["bottom"]) / 2))
    return part.extract_text() or ""


def _page_cells(page, number):
    out = []
    for top, bottom, cut in boxes(page.rects, page.width):
        split = NUMBER_X if has_columns(page.rects, top, bottom) else 0
        row_no = _text(page, lambda x, y: top < y <= bottom and x < split).strip()
        text = _text(page, lambda x, y: top < y <= bottom and x >= split)
        lines = [line for line in text.splitlines() if line.strip()]
        if lines or row_no:
            out.append(Cell(number, row_no, lines, cut))
    return out


def _read_pages(job):
    import pdfplumber
    path, numbers = job
    with pdfplumber.open(path) as pdf:
        return [asdict(c) for n in numbers for c in _page_cells(pdf.pages[n - 1], n)]


def read_cells(path, workers=None):
    """[Cell] of the whole file in reading order. Pages are shared between a few processes."""
    import pdfplumber
    with pdfplumber.open(path) as pdf:
        count = len(pdf.pages)
    workers = workers or min(4, os.cpu_count() or 1)
    jobs = [(str(path), list(range(start, count + 1, workers))) for start in range(1, workers + 1)]
    with ProcessPoolExecutor(workers) as pool:
        cells = [Cell(**c) for part in pool.map(_read_pages, jobs) for c in part]
    return sorted(cells, key=lambda c: c.page)  # stable: rows of a page keep their order
