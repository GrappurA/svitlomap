"""Tidy a cell of VOE's free text before it is read as streets. Pure logic.

- A range or ordinal broken over lines («2-» + «4», «1-» + «й») is joined again.
- Street types get one spelling each, the one common/address_key.py knows («провул.»,
  «провулок» -> «пров.», «тупік» -> «тупик», «бульв.» -> «бульвар», «шоссе» -> «шосе»).
  «пр.» stays: VOE writes it for both проспект («пр.Юності») and провулок («1-й пр. Вишневий»).
- Two names glued by a missing comma («КармелюкаМічуріна») are split.
- Brackets: kept as commas when they hold streets («м. Вінниця вул. (Миколаївська)»,
  «склади ВКФ (вул.Енергетична)»), dropped when they hold a note («(ДАЧІ)», «(резерв)»).
"""
import re

_UPPER = "А-ЩЬЮЯҐЄІЇ"
_LOWER = "а-щьюяґєії"
_TYPES = [
    (r"провулок|провул\.?|пров\.?", "пров."),
    (r"тупік|тупик", "тупик"),
    (r"бульвар|бульв\.?|б-р", "бульвар"),
    (r"проспект|просп\.?", "просп."),
    (r"пр\.", "пр."),
    (r"вулиця|вул(?:\.|,)?", "вул."),
    (r"площа|пл\.", "пл."),
    (r"шоссе|шосе|шесе", "шосе"),
    (r"проїзди|проїзд", "проїзд"),
]
_TYPE_RE = [(re.compile(rf"(?<![{_LOWER}{_UPPER}])(?:{p})(?:(?<=[.,])|(?![{_LOWER}{_UPPER}]))", re.I), r)
            for p, r in _TYPES]


def join_lines(lines):
    """One text from a cell's lines, with ranges and ordinals broken at a line end joined."""
    text = ""
    for line in lines:
        line = line.strip()
        if text.endswith("-") and line[:1].isalnum():
            text += line
        else:
            text += (" " if text else "") + line
    return text


def _brackets(text):
    def keep_or_drop(match):
        inner = match.group(1)
        before = text[max(0, match.start() - 6):match.start()].lower()
        if re.search(r"вул|пров", inner, re.I) or "вул" in before:
            return ", " + inner + ", "
        return " "
    return re.sub(r"\(([^()]*)\)", keep_or_drop, text)


def normalize(text):
    text = re.sub(r"[«»“”„]", '"', text)
    text = re.sub(r"[’ʼ‘`]", "'", text)
    text = re.sub(r"(\d)\s*-\s+(?=\d|й\b)", r"\1-", text)  # «2- 4», «1- й»
    text = re.sub(rf"([{_LOWER}]{{3}})([{_UPPER}][{_LOWER}])", r"\1, \2", text)
    text = _brackets(text)
    for pattern, replacement in _TYPE_RE:
        text = pattern.sub(f" {replacement} ", text)
    return " ".join(text.split())
