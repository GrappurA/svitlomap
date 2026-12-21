"""Read address rows from Прикарпаттяобленерго's 12 GPV PDFs (file I/O; needs pdfplumber).

Every row carries its own черга and підчерга: [черга, підчерга, район, settlement, street,
houses]. Rows come out as addresses/catalog.py takes them: [subqueue, settlement, street, houses].
"""
import json
from concurrent.futures import ProcessPoolExecutor

SUBQUEUES = [f"{queue}.{half}" for queue in range(1, 7) for half in (1, 2)]


def clean(cell):
    return " ".join((cell or "").split())


def address_rows(table_rows, subqueue):
    """Rows of one PDF, which must all belong to its subqueue; the header row is left out."""
    rows = []
    for row in table_rows:
        if len(row) != 6:
            raise ValueError(f"{subqueue}: expected 6 columns, got {len(row)}: {row}")
        queue, half, _, settlement, street, houses = map(clean, row)
        if queue == "Черга":
            continue
        if f"{queue}.{half}" != subqueue:
            raise ValueError(f"row of {queue}.{half} in the PDF of {subqueue}: {row}")
        rows.append([subqueue, settlement, street, houses])
    return rows


def parse_pdf(path):
    import pdfplumber  # only needed when the cached rows are missing

    rows = []
    with pdfplumber.open(str(path)) as document:
        for page in document.pages:
            for table in page.extract_tables():
                rows += table
            page.close()
    return address_rows(rows, path.stem)


def load_rows(folder, cache_path, reparse=False):
    """Cached rows if present, else parse the 12 PDFs and write the cache."""
    if cache_path.exists() and not reparse:
        return json.loads(cache_path.read_text(encoding="utf-8"))
    paths = [folder / f"{subqueue}.pdf" for subqueue in SUBQUEUES]
    with ProcessPoolExecutor(max_workers=4) as pool:
        rows = [row for part in pool.map(parse_pdf, paths) for row in part]
    cache_path.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
    return rows
