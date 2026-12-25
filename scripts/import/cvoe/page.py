"""Чернівціобленерго's address search page (oblenergo.cv.ua/shutdowns-search/<district>/). Pure logic.

The page holds the whole district, one row a house:
<div><s>м. Чернівці</s><p>вул. РУСЬКА</p><b>буд. 263</b><u>12</u></div>
Groups are 1 to 12. The app stores the same twelve as 1.1 … 6.2 (group 1 is 1.1, 2 is 1.2, 12 is
6.2; packages/shared/src/group-label.ts shows them as groups again).
"""
import html
import re

_ROW = re.compile(r"<div><s>(.*?)</s><p>(.*?)</p><b>(.*?)</b><u>(.*?)</u></div>", re.S)
_PLACE = re.compile(r"^(?:м|с|смт|сел)\.\s*")
_HOUSE = re.compile(r"^буд\.\s*")


def subqueue(group):
    number = int(group)
    if not 1 <= number <= 12:
        raise ValueError(f"group {group!r}")
    return f"{(number + 1) // 2}.{2 - number % 2}"


def _text(cell):
    return " ".join(html.unescape(cell).split())


def _settlement(cell):
    """«с. ЧАГОР» -> «Чагор»: the page writes some names in capitals."""
    return " ".join(w[:1].upper() + w[1:].lower() for w in _PLACE.sub("", _text(cell)).split())


def read_page(page):
    """[{settlement, street, house, subqueue}]. Raises when a row does not have this shape."""
    rows = _ROW.findall(page)
    if not rows or len(rows) != page.count("<u>") - 1:  # the heading row has a <u> too
        raise ValueError(f"{len(rows)} rows read, {page.count('<u>') - 1} on the page")
    return [{"settlement": _settlement(place), "street": _text(street),
             "house": _HOUSE.sub("", _text(house)), "subqueue": subqueue(_text(group))}
            for place, street, house, group in rows]
