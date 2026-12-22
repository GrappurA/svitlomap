"""list.json entries -> the rows citylist/ takes, and each house's subqueues. Pure logic."""
from dataclasses import dataclass

from addresses.streets import key_of
from citylist.houses import parse_houses
from khmelnytskyi.names import house_text, street_name


@dataclass
class Row:
    settlement: str
    street: str
    houses: str
    subqueue: str


def house_queues(entries):
    """{(settlement, street key, house key): {subqueue}}, to compare two lists."""
    out = {}
    for e in entries:
        street = key_of(street_name(e["street"]))
        for key in parse_houses(house_text(e["house"])).exact:
            out.setdefault((e["settlement"], street, key), set()).add(e["subqueue"])
    return out


def to_rows(entries):
    """One Row per settlement, street and subqueue."""
    cells = {}
    for e in entries:
        cell = cells.setdefault((e["settlement"], street_name(e["street"]), e["subqueue"]), [])
        cell.append(house_text(e["house"]))
    return [Row(s, street, ", ".join(houses), q) for (s, street, q), houses in cells.items()]
