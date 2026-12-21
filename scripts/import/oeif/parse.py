"""Read the 12 PDFs (1.1.pdf … 6.2.pdf) into rows. The file read is the only side effect.

Columns: черга, підчерга, район, населений пункт, вулиця, будинки. A row's черга and підчерга
must be the ones the file is named after, else the parse stops.
"""
import re
from dataclasses import dataclass

import pdfplumber

from oeif.cells import table_rows

SUBQUEUES = tuple(f"{q}.{s}" for q in range(1, 7) for s in (1, 2))
COLUMNS = 6
_LATIN = str.maketrans("ABCEHIKMOPTXaceiopxy", "АВСЕНІКМОРТХасеіорху")
_CYRILLIC = re.compile(r"[а-яіїєґ]", re.I)


class ParseError(Exception):
    pass


@dataclass(frozen=True)
class Row:
    subqueue: str
    district: str
    settlement: str
    street: str   # "" for a settlement listed without streets
    houses: str   # as printed; "" when the row names none


def fix_letters(text):
    """Latin look-alikes inside a Cyrillic word become Cyrillic («Бaндери»)."""
    return re.sub(r"[^\s.,()-]+",
                  lambda m: m.group().translate(_LATIN) if _CYRILLIC.search(m.group()) else m.group(),
                  text)


def rows_of(cells, subqueue):
    """Table rows of one file -> Rows; header rows are skipped.

    A row cut by a page break comes as a line without черга: its cells continue the row before."""
    rows = []
    for row in cells:
        if len(row) != COLUMNS:
            raise ParseError(f"{subqueue}: a table with {len(row)} columns")
        queue, sub, district, settlement, street, houses = row
        if queue.startswith("Черга"):
            continue
        if f"{queue}.{sub}" != subqueue:
            raise ParseError(f"{subqueue}: row of {queue!r}.{sub!r}: {row}")
        rows.append(Row(subqueue, district, fix_letters(settlement), fix_letters(street), houses))
    return rows


def page_cells(page):
    rules = [r for r in page.rects]
    lines = {round((r["top"] + r["bottom"]) / 2, 1) for r in rules if r["height"] < 1}
    borders = sorted({round((r["x0"] + r["x1"]) / 2, 1) for r in rules if r["width"] < 1})
    if not lines:
        return []
    return table_rows(page.chars, lines, borders)


def read_pdf(path, subqueue):
    with pdfplumber.open(path) as pdf:
        cells = []
        for page in pdf.pages:
            cells += page_cells(page)
            page.close()
    return rows_of(cells, subqueue)


def read_all(folder):
    """Rows of all 12 files; a missing file stops the import."""
    missing = [q for q in SUBQUEUES if not (folder / f"{q}.pdf").exists()]
    if missing:
        raise ParseError(f"{folder}: no PDF for {', '.join(missing)}")
    return [row for q in SUBQUEUES for row in read_pdf(folder / f"{q}.pdf", q)]
