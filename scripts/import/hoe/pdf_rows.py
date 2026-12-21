"""Cell rows of HOE's address table, read by the table's drawn lines (pdfplumber).

Text lines are no use here: house lists and long street names wrap above and below their row."""
import pdfplumber

HEADER = "Населений пункт"


def read_rows(path):
    """[(page number, [settlement, street, houses, subqueue])], cells as printed."""
    rows = []
    with pdfplumber.open(path) as pdf:
        for number, page in enumerate(pdf.pages, 1):
            tables = page.find_tables()
            if len(tables) != 1:
                raise ValueError(f"page {number}: {len(tables)} tables, expected 1")
            for cells in tables[0].extract():
                if len(cells) != 4:
                    raise ValueError(f"page {number}: {len(cells)} columns, expected 4")
                if cells[0] != HEADER:
                    rows.append((number, [c or "" for c in cells]))
    return rows
