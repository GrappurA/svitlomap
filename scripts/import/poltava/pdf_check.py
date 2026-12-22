"""Print random coloured buildings beside the PDF's plain text, to be judged by eye.

    ./.venv/Scripts/python -I -X utf8 scripts/import/poltava/pdf_check.py [how many] [seed]

The text is the page as pdfplumber gives it (data/poltava/list.txt), not the reader's tokens. The
підчерга of a place in it is the last heading before it.
"""
import json
import random
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from citylist.match import typed  # noqa: E402
from poltava.aliases import SPELLING  # noqa: E402
from poe.sample import pattern  # noqa: E402

DATA = ROOT / "data" / "poltava"
HEADING = re.compile(r"(Перша|Друга|Третя|Четверта|П.ята|Шоста) черга (І{1,2}|I{1,2}) підчерга")
CITY_QUEUES = ("1.1", "3.1", "5.1")  # the only headings with streets of Полтава
QUEUES = ("Перша", "Друга", "Третя", "Четверта", "П", "Шоста")


def headings(text):
    return [(m.start(), f"{next(n for n, q in enumerate(QUEUES, 1) if m.group(1).startswith(q))}.{len(m.group(2))}")
            for m in HEADING.finditer(text)]


def under(position, heads):
    return next((q for start, q in reversed(heads) if start <= position), "?")


def mentions(b, text):
    """Matches of the building's street, in any of its spellings in the list."""
    for name in b["listed"]:
        bare = " ".join(name.split()[1:]) if typed(name) else name
        spelled = [bare] + [listed for (_, listed), right in SPELLING.items() if right == bare]
        either = "|".join(pattern(s) for s in spelled)
        yield from re.finditer(rf"(?<!\w)(?:{either})(?!\w)", text, re.I)


def evidence(b, text, heads):
    """A line from the building's own підчерга, then every mention under another one of the city's.

    For a house the list names, only mentions with that number close behind count as its own."""
    own, others = [], []
    number = pattern(b["house"])
    for match in mentions(b, text):
        subqueue = under(match.start(), heads)
        rest = text[match.end():match.end() + 900]
        house = re.search(rf"(?<![\d/]){number}(?![\d/]|[а-я](?![а-я]))", rest, re.I)
        before = text[max(0, match.start() - 40):match.start()]
        line = f"{subqueue} …{before}[{match.group()}]{rest[:45]}…"
        if house:
            line += f" …{rest[max(0, house.start() - 15):house.end() + 8]}…"
        if subqueue != b["subqueue"]:
            others += [line] if subqueue in CITY_QUEUES else []
        elif house or b["rule"] == "whole":
            own.append(line)
    return (own[:1] or ["NOT FOUND"]) + others[:4]


def main():
    count = int(sys.argv[1]) if len(sys.argv) > 1 else 60
    rng = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 1)
    text = " ".join(re.sub(r"=== \d+", " ", (DATA / "list.txt").read_text(encoding="utf-8")).split())
    heads = headings(text)
    print("headings:", heads)
    buildings = json.loads((DATA / "shipped.json").read_text(encoding="utf-8"))
    for number, b in enumerate(rng.sample(buildings, count), 1):
        print(f"{number}. {b['settlement']} | {b['street']}, {b['house']} -> {b['subqueue']} ({b['rule']})")
        for line in evidence(b, text, heads):
            print("     ", line)


if __name__ == "__main__":
    main()
