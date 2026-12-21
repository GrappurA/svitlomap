"""One settlement's text -> tokens. Pure logic."""
import re

from poe.normalize import L, SITE, TIE

_TYPES = [
    (r"вулиця|вул", "вулиця"), (r"провулок|провул|пров", "провулок"),
    (r"проспект|просп|прос|пр-т", "проспект"), (r"бульвар|бульв|б-р", "бульвар"),
    (r"узвіз", "узвіз"), (r"шоссе|шосе", "шосе"), (r"майдан|м-н", "майдан"),
    (r"площа|пл", "площа"), (r"проїзд", "проїзд"), (r"тупик|тупік", "тупик"), (r"алея", "алея")]
_TYPE = "|".join(p for p, _ in _TYPES)
_END = rf"(?![{L}A-Za-z])"
_HOUSE = rf"\d+(?:-?[{L}]{_END})?(?:/\d+(?:[{L}]{_END})?)?"
_LIST_LETTER = r"\d+\s(?-i:[а-яґєії])(?=\s*[,;.]|$)"  # «24 в,» but not «42 Г.Чорнобильців»
TOKEN = re.compile("|".join([
    r"(?P<odd>⟦[^⟧]*⟧"                                   # a bracket nobody could read
    rf"|\d+-й-\d+-й(?:\s+[{L}]+\.?)?"                    # «1-й-9-й Проїзд.»
    rf"|{_HOUSE}(?:\s*кв\.\s*\d+)+"                      # flats only
    rf"|\d+\s?[{L}]-[{L}]{_END}"                         # «103а-г», «5 б-г»
    rf"|{_HOUSE}-{_HOUSE}(?:[-/]\d[^\s,;.]*)+"           # «23/83-2/1»
    rf"|\d[^\s,;.¦]*[|_A-Za-z][^\s,;.]*"                  # «97|22», «51/2_14», «28G»
    rf"|\d+(?!вул|пров|туп)[{L}]{{2,3}}{_END}"            # «34гп»
    rf"|\d+[{L}]\d[^\s,;.]*)",                           # «59а60»
    rf"(?P<ord>\d+-(?:й|ша|га|тя){_END})",
    rf"(?P<type>(?<![{L}'‿-])(?:{_TYPE}){_END}(?!-[{L}])\.?)",
    rf"(?P<word>\d+{TIE}[{L}]+|[{L}]+(?:{TIE}\d+)?(?:['{TIE}-][{L}]+)*\.?)",
    rf"(?P<range>{_HOUSE}-{_HOUSE})",
    rf"(?P<house>{_LIST_LETTER}|{_HOUSE})",
    r"(?P<old>‹[^›]*›)", r"(?P<dash>-)", r"(?P<comma>,)", r"(?P<stop>[.;:])",
    rf"(?P<site>{SITE})", r"(?P<other>\S)"]), re.I)


def type_of(text):
    word = text.lower().rstrip(".")
    return next(kind for pattern, kind in _TYPES if re.fullmatch(pattern, word))


def tokens(text):
    """[(kind, text, whether a space comes before it)]; a word's own full stop is cut off into
    a «stop» unless the word is an initial («П.», «Ст.»)."""
    out = []
    for match in TOKEN.finditer(text):
        kind, value = match.lastgroup, match.group()
        spaced = match.start() == 0 or text[match.start() - 1].isspace()
        if kind == "word" and value.endswith(".") and len(value) > 3:
            out += [(kind, value[:-1], spaced), ("stop", ".", False)]
        elif kind == "house":
            out.append((kind, value.replace(" ", ""), spaced))
        else:
            out.append((kind, value, spaced))
    return out
