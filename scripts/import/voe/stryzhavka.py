"""Стрижавка's streets in VOE's text: «смт.Стрижавка(Стадіонна,Зарічна,...)». Pure logic.

The list can run over several lines; it takes the subqueue of the line it starts on. A street
VOE lists under two subqueues comes out twice.
"""
import re

from voe.entries import read_entries
from voe.normalize import normalize

START = re.compile(r"смт\.?\s*Стрижавка\s*\(")


def _lists(lines):
    """[(subqueue, text inside the brackets)]."""
    out = []
    for index, (subqueue, text) in enumerate(lines):
        for match in START.finditer(text):
            inner, rest = "", text[match.end():]
            following = iter(t for _, t in lines[index + 1:])
            while ")" not in rest:
                inner += rest + " "
                rest = next(following, ")")
            out.append((subqueue, inner + rest[:rest.index(")")]))
    return out


def stryzhavka_streets(lines):
    """[(subqueue, street name, street type or None)], each pair once, in order.

    lines: [(subqueue, text)] of the service area that lists Стрижавка, in reading order."""
    seen, out = set(), []
    for subqueue, inner in _lists(lines):
        for piece in inner.split(","):
            entries, _ = read_entries([normalize(piece)])
            for entry in entries:
                key = (subqueue, entry.name, entry.kind)
                if key not in seen:
                    seen.add(key)
                    out.append(key)
    return out
