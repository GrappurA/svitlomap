"""Вінниця: houses whose answer is in one group, to ask VOE again because houses may have left it. No network.

    ./.venv/Scripts/python -X utf8 scripts/grey_houses/vinnytsia_recheck.py <folder with the lookup script's files> 6.1

Writes docs/grey-houses/vinnytsia-round9/recheck-<group>.csv. One house of every street comes first, then a second
one, and so on, so that a run stopped early still says something about every street.
"""
import sys
from collections import defaultdict
from pathlib import Path

from lists import key_of, natural
from vinnytsia_next import load, write

from vinnytsia.rounds import queues


def by_turns(addresses):
    """The first house of every street, then the second of every street, and so on."""
    streets = defaultdict(list)
    for asked in sorted(addresses, key=lambda a: (key_of(a[1]), natural(a[2]))):
        streets[asked[:2]].append(asked)
    turns = [(turn, asked) for houses in streets.values() for turn, asked in enumerate(houses)]
    return [asked for _, asked in sorted(turns, key=lambda t: t[0])]


def main(folder, group):
    joined, names, _, _ = load(Path(folder))
    asked = by_turns(a for a, row in joined.kept.items() if group in queues(row))
    write(f"recheck-{group}", [(a, f"was {joined.kept[a]['queue']}") for a in asked], names)
    print(len(asked), "houses on", len({a[:2] for a in asked}), "streets")


if __name__ == "__main__":
    main(*sys.argv[1:])
