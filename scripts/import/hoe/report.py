"""What looks wrong in the list. Reported, never changed. Pure logic."""
import re
from collections import defaultdict

from common.address_key import house_key

GAP = 100  # a house number this far above the next one down on its street is suspect


def conflicts(entries):
    """Houses listed under more than one підчерга."""
    queues = defaultdict(set)
    for e in entries:
        queues[(e["settlement"], e["street"], house_key(e["house"]))].add(e["subqueue"])
    return [{"settlement": s, "street": st, "house": h, "subqueues": sorted(q)}
            for (s, st, h), q in queues.items() if len(q) > 1]


def odd_numbers(entries):
    """Numbers far out of line with their street, e.g. «334», «378» after «69»."""
    streets = defaultdict(dict)
    for e in entries:
        match = re.match(r"\d+", e["house"])
        if match:
            streets[(e["settlement"], e["street"])].setdefault(int(match.group()), set()).add(e["house"])
    found = []
    for (settlement, street), numbers in streets.items():
        ordered = sorted(numbers)
        for i in range(1, len(ordered)):
            if ordered[i] - ordered[i - 1] > GAP:
                found += [{"settlement": settlement, "street": street, "house": house,
                           "below": ordered[i - 1]}
                          for number in ordered[i:] for house in sorted(numbers[number])]
                break
    return found


def not_houses(entries):
    """Entries that do not read as a house number («оп 217», «12-ий км»)."""
    number = re.compile(r"\d+[^\W\d_]?([/-]\d*[^\W\d_]?)*"
                        r'|\d+(/\d+)?\s?["(][^\W_]+[")]|.*(корп|кор|к|під|п|буд)\.\s*\d+')
    return [e for e in entries if not number.fullmatch(e["house"])]
