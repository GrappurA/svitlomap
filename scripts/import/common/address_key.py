"""Mirrors packages/shared/src/address-key.ts. Both are tested against address-key-cases.json."""
import re

_TYPES = {
    "вулиця": ("вулиця", "вул"),
    "проспект": ("проспект", "просп", "пр-т"),
    "площа": ("площа", "пл"),
    "провулок": ("провулок", "пров"),
    "бульвар": ("бульвар", "б-р"),
    "узвіз": ("узвіз",), "шосе": ("шосе",), "тупик": ("тупик",), "алея": ("алея",),
    "дорога": ("дорога",), "проїзд": ("проїзд",),
}
TYPE_WORDS = {word: kind for kind, words in _TYPES.items() for word in words}
_LOOKALIKES = str.maketrans("ABCEHIKMOPTX", "АВСЕНІКМОРТХ")


def street_key(name):
    """(street type, sorted name words). Initials are dropped; no type means "вулиця"."""
    text = re.sub(r"[’ʼ‘`]", "'", name.lower())
    text = re.sub(r"(?<![\w'])[^\W\d_]\.", " ", text)
    kind, words = "вулиця", set()
    for word in re.findall(r"[\w'-]+", text):
        if word in TYPE_WORDS:
            kind = TYPE_WORDS[word]
        elif len(word) > 1:
            words.add(word)
    return kind, sorted(words)


def house_key(house):
    key = re.sub(r"[\s\"'«».]", "", house).upper().translate(_LOOKALIKES)
    return re.sub(r"(?<!\d)-|-(?!\d)", "", key)  # a dash between digits is a range: keep it
