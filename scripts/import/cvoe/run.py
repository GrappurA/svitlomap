"""Read the saved district pages into data/chernivtsi/list.json. Run from the project root:

    ./.venv/Scripts/python -I -X utf8 scripts/import/cvoe/run.py [--fetch]

Pages are data/chernivtsi/site/<district>.html; --fetch downloads them again (about 14 MB).
"""
import json
import sys
import urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from cvoe.page import read_page  # noqa: E402

DATA = ROOT / "data" / "chernivtsi"
URL = "https://oblenergo.cv.ua/shutdowns-search/{}/"
DISTRICTS = {1: "Чернівецька", 5: "Заставнівська", 6: "Кіцманська", 8: "Новоселицька",
             11: "Сторожинецька"}  # the city's own and those its near villages are in


def fetch(district, path):
    request = urllib.request.Request(URL.format(district), headers={"User-Agent": "SvitloMap/1.0"})
    with urllib.request.urlopen(request, timeout=100) as answer:
        page = answer.read()
    read_page(page.decode("utf-8"))  # never keep a page that does not read
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(page)


def main(argv):
    entries = []
    for district in DISTRICTS:
        path = DATA / "site" / f"{district}.html"
        if "--fetch" in argv:
            fetch(district, path)
        rows = read_page(path.read_text(encoding="utf-8"))
        print(f"{DISTRICTS[district]}: {len(rows)} rows")
        entries += [{**row, "district": district} for row in rows]
    (DATA / "list.json").write_text(json.dumps(entries, ensure_ascii=False, indent=0), encoding="utf-8")
    print("per підчерга", sorted(Counter(e["subqueue"] for e in entries).items()))


if __name__ == "__main__":
    main(sys.argv[1:])
