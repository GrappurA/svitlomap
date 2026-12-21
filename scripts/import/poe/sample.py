"""Print random entries of list.json beside the PDF's plain page text, to be judged by eye.

    .venv/Scripts/python.exe scripts/import/poe/sample.py [per subqueue] [seed]

The text comes straight from the page (no boxes, no tokens). For a house: what stands before the
street, the street, everything between it and the house that is not a number, and the house.
"""
import json
import random
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parents[3] / "data" / "poltava"


def page_texts(pages):
    import pdfplumber
    with pdfplumber.open(DATA / "list.pdf") as pdf:
        return {n: " ".join(pdf.pages[n - 1].extract_text().split()) for n in pages}


def pattern(text):
    """The entry's spelling, with any spaces, dashes and quotes between its parts."""
    return r"[\s.\-\"«»“”']*".join(re.escape(p) for p in re.findall(r"[^\W\d_]+|\d+", text))


def shown(item, text):
    """Every place on the page where the street is followed by the house, shortest first."""
    out = []
    for match in re.finditer(pattern(item["street"]), text, re.I):
        before = text[max(0, match.start() - 45):match.start()]
        rest = text[match.end():match.end() + 1500]
        if "house" not in item:
            out.append((0, f"…{before}[{match.group()}]{rest[:25]}…"))
            continue
        house = re.search(rf"(?<![\d/]){pattern(item['house'])}(?![\d/]|[а-я](?![а-я]))", rest, re.I)
        if house:
            between = re.sub(r"[\d\s,/]+(?:[а-яґєії](?![а-яґєії]))?", " ", rest[:house.start()], flags=re.I)
            out.append((house.start(), f"…{before}[{match.group()}] <{' '.join(between.split())}> "
                                       f"…{rest[max(0, house.start() - 12):house.end() + 10]}…"))
    return [line for _, line in sorted(out)[:2]] or ["NOT FOUND ON THE PAGE"]


def main():
    count = int(sys.argv[1]) if len(sys.argv) > 1 else 12
    rng = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 1)
    data = json.loads((DATA / "list.json").read_text(encoding="utf-8"))
    items = data["houses"] + data["whole_streets"]
    picked = []
    for subqueue in sorted({i["subqueue"] for i in items}):
        picked += rng.sample([i for i in items if i["subqueue"] == subqueue], count)
    texts = page_texts({i["pages"][0] for i in picked})
    for number, item in enumerate(picked, 1):
        page = item["pages"][0]
        print(f"{number}. {item['subqueue']} p{page} {item['settlement']}"
              f"{' (doubt)' if item.get('settlement_doubt') else ''} | {item['type']} | "
              f"{item['street']} | {item.get('house', 'WHOLE')}")
        for line in shown(item, texts[page]):
            print("     ", line)


if __name__ == "__main__":
    main()
