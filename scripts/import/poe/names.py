"""One key for the spellings of a street («О.Пчілки», «Пчілки О.», «Олени Пчілки»). Pure logic.

Used only to find conflicts; the list itself keeps the document's spelling.
"""
import re


def _parts(name):
    text = name.lower().replace("’", "'")
    initials = re.findall(r"(?<![\w'])([^\W\d_])\.", text)
    text = re.sub(r"(?<![\w'])[^\W\d_]{1,2}\.", " ", text)
    return initials, frozenset(re.findall(r"[\w'-]+", text))


class Spellings:
    """Joins an initialled name to the one full name in the same settlement it can stand for."""

    def __init__(self, names):
        self.full = {words for initials, words in map(_parts, names) if not initials and words}

    def key(self, name):
        initials, words = _parts(name)
        if initials:
            fits = [f for f in self.full if words < f and all(
                any(w.startswith(i) for w in f - words) for i in initials)]
            if len(fits) == 1:
                words = fits[0]
        return " ".join(sorted(words))
