"""Turn LOE's published hourly-outage (GPV) PDF into address rows.

Usage: python -I parse.py <gpv.pdf> <out.json>   (needs pdfplumber)
Output: [[subqueue, settlement, street, "house, house, ..."], ...]
"""
import json
import re
import sys

import pdfplumber

SUBQUEUE = re.compile(r"^[1-6]\.[12]$")


def clean(cell):
    return " ".join((cell or "").split())


def main():
    rows, seen, current = [], [], None
    with pdfplumber.open(sys.argv[1]) as document:
        for page in document.pages:
            for table in page.extract_tables():
                for row in table:
                    if len(row) != 5:
                        continue
                    queue, _, settlement, street, houses = map(clean, row)
                    # The subqueue cell is merged: it appears once, then stays blank.
                    if SUBQUEUE.match(queue):
                        if queue != current:
                            seen.append(queue)
                        current = queue
                    if current and settlement and street and houses:
                        rows.append([current, settlement, street, houses])
            page.close()
    with open(sys.argv[2], "w", encoding="utf-8") as out:
        json.dump(rows, out, ensure_ascii=False)
    print("rows:", len(rows), "subqueue order:", seen)


if __name__ == "__main__":
    main()
