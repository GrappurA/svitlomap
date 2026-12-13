"""Spot Overture entries that are clearly not a place to sit and charge.

Deliberately narrow: a doubtful entry stays, and users can report it.
"""
import re
import unicodedata

_KEYWORDS = (
    ("rental", r"оренда|прокат"),
    ("repair or equipment", r"ремонт|обладнання|equipment|каміни печі"),
    ("catering service", r"кейтеринг|фуршет"),
    ("company, not a venue", r"restaurant company|franchising group|ресторанного бізнесу|офісний центр"),
    ("shop or other business", r"rozetka|напівфабрикати|перукарня|сміттєзвалище|airlines"),
)

_CITY_STREET = re.compile(
    r"^(м\.\s*)?льв[іо]в[\s,]+(вул\b|вулиця|улица|пл\b|площа|проспект|пр\.)|^м\.\s*львів\s*,"
)
# A street-like word: an adjective or genitive ending.
_STREET_WORD = r"[а-яіїєґ'’-]+(?:ська|цька|зька|ого|на|ова|єва|ева|и)"
_NUMBER = r"\d+\s*[а-яіa-z]?"
_STREET_NUMBER = re.compile(rf"^{_STREET_WORD}\s*,?\s*{_NUMBER}$")
_INITIAL_STREET_NUMBER = re.compile(rf"^[а-яіїєґ]\.\s*[а-яіїєґ'’-]+\s*,?\s*{_NUMBER}$")
_CITY_BARE_STREET = re.compile(rf"^льв[іо]в\s+{_STREET_WORD}(\s*,?\s*{_NUMBER})?$")


def is_address(name):
    text = name.strip().lower()
    return any(
        pattern.search(text)
        for pattern in (_CITY_STREET, _STREET_NUMBER, _INITIAL_STREET_NUMBER, _CITY_BARE_STREET)
    )


def junk_reason(name, category):
    """Why the entry should be dropped, or None to keep it."""
    # NFKC turns decorative "mathematical bold" letters into ordinary ones.
    text = unicodedata.normalize("NFKC", name or "").strip().lower()
    if not any(ch.isalpha() for ch in text):
        return "no letters in name"
    if is_address(text):
        return "address used as a name"
    for reason, pattern in _KEYWORDS:
        if re.search(pattern, text):
            return reason
    if category == "library" and re.search(r"university|mathematical society", text):
        if not re.search(r"librar|бібліот", text):
            return "institution, not a library"
    return None
