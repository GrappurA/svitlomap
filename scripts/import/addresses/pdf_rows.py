"""Read address rows from LOE's GPV PDF (file I/O; needs pdfplumber).

Rows: [subqueue, settlement, street, "house, house, ..."]. The subqueue cell is merged in the
PDF: it appears once and stays blank for the rows below it.
"""
import json
import re

SUBQUEUE = re.compile(r"^[1-6]\.[12]$")


def _clean(cell):
    return " ".join((cell or "").split())


def parse_pdf(pdf_path):
    import pdfplumber  # only needed when the cached rows are missing

    rows, current = [], None
    with pdfplumber.open(str(pdf_path)) as document:
        for page in document.pages:
            for table in page.extract_tables():
                for row in table:
                    if len(row) != 5:
                        continue
                    queue, _, settlement, street, houses = map(_clean, row)
                    if SUBQUEUE.match(queue):
                        # The list runs 1.1 to 6.2. Going back means the layout changed.
                        if current and queue < current:
                            raise ValueError(f"subqueue {queue} after {current}: check the PDF")
                        current = queue
                    if current and settlement and street and houses:
                        rows.append([current, settlement, street, houses])
            page.close()
    return rows


def load_rows(pdf_path, cache_path, reparse=False):
    """Cached rows if present, else parse the PDF and write the cache."""
    if cache_path.exists() and not reparse:
        return json.loads(cache_path.read_text(encoding="utf-8")), "cache"
    rows = parse_pdf(pdf_path)
    cache_path.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
    return rows, "pdf"
