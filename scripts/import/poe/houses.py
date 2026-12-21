"""Check one street's house list. Pure logic.

The document uses a dash both for a range («1-60») and, now and then, for a slash («8/7, 8-7»),
and drops commas («5354» for 53, 54). Whatever may be either goes to the report.
"""
import re

from common.address_key import house_key

MANY = 5  # numbers needed before one of them can be called out of line


def number(house):
    return int(re.match(r"\d+", house).group())


def out_of_line(houses):
    """Numbers that look like two glued ones: three digits and over twice the next biggest."""
    values = sorted({number(h) for h in houses})
    if len(values) < MANY or values[-1] < 100 or values[-1] <= 2 * values[-2]:
        return []
    return [h for h in houses if number(h) == values[-1]]


def read_range(text):
    """(first, last) house keys, or None when the dash cannot be a range («29-14», «6д-1»)."""
    first, last = text.split("-") if text.count("-") == 1 else (None, None)
    if not first or not last or "/" in text or number(first) >= number(last):
        return None
    return house_key(first), house_key(last)


def slash_twin(first, last, houses):
    """Whether the list, or the street elsewhere, has «1/3» next to «1-3»."""
    return any(h == f"{number(first)}/{last}" or h.startswith(f"{number(first)}/{number(last)}")
               for h in houses)
