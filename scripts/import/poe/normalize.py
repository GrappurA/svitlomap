"""Tidy one row's text before it is read as streets. Pure logic.

Names holding a number («23 Вересня», «323 км», «146 Батальйону ТРО») are tied together with TIE,
so that the number is not taken for a house. Firms become SITE. Brackets become an old street
name ‹…›, a list of houses, or an unreadable piece ⟦…⟧.
"""
import re

L = "А-ЩЬЮЯҐЄІЇЭЫЁЪа-щьюяґєіїэыёъ"
UP = "А-ЩЬЮЯҐЄІЇ"
TIE = "‿"
SITE = "¦"
_MONTH = ("Січня|Лютого|Березня|Квітня|Травня|Червня|Липня|Серпня|Вересня|Жовтня|Листопада|Грудня")
_FIRM = "ТОВ|ПрАТ|ПРАТ|ПАТ|АТ|ПП|МПП|ФОП|ФО|СТ|КП|ДП|ДПТНЗ|ПВП|ООО|КАТП|Побут|АБЗ|РСУ-58|БФ"
_FIRMS = [
    re.compile(rf'(?<![{L}])(?:[{UP}]{{2,}}[{L}-]*\s*)+"[^"]*"'),
    re.compile(r'"[^"]*"'),
    re.compile(rf"(?<![{L}])(?:{_FIRM})(?![{L}])[^,;¦]*?(?=[,;¦]|$|(?<![{L}])(?:с|м)\.|(?<![{L}])вул)"),
    re.compile(rf"(?<![{L}])[{UP}][{L}'-]+\s+[{UP}]\.\s?[{UP}]\.?(?=\s*(?:[,;¦]|$|[{UP}]{{2}}))"),
]
_HOUSES = re.compile(rf"[\s\d,/№.-]*(?:\d+\s?[{L}]?(?![{L}])[\s,/.-]*)+")
_OLD_NAME = re.compile(rf"(?:\d+[- ])?[{L}][{L}'’. -]*")


def join_lines(lines):
    """One text; a list wrapped inside a number («84» + «/16», «20» + «а,») is joined again.

    A number that may be cut in two (a digit at the line end, a digit at the next start) is
    marked unreadable: «1» + «43» can be 1 and 43, or 143."""
    text = ""
    for line in (line.strip() for line in lines):
        if re.search(r"\d$", text) and re.match(rf"/|[{L.lower()}](?![{L}.])", line):
            text += line
        elif re.search(r"\d$", text) and re.match(r"\d", line):
            text += "|" + line
        else:
            text += (" " if text else "") + line
    return text


def _bracket(match):
    inner = match.group(1).strip(" ,.")
    if '"' in inner or "/г" in inner:
        return " "  # a firm or a note
    if _HOUSES.fullmatch(inner):
        return ", " + inner + " "
    if _OLD_NAME.fullmatch(inner) and "парні" not in inner:
        return f" ‹{inner}› "
    return f" ⟦{inner}⟧ "


def normalize(text):
    text = re.sub(r"[«»“”„]", '"', text)
    text = re.sub(r"[’ʼ‘`]", "'", text)
    text = re.sub(r"[–—]", "-", text)
    text = re.sub(r"Загону\s*\"\s*од[иіi]н\s*\"", "Загону Один", text, flags=re.I)
    text = text.replace('"Енеїди"', "Енеїди")
    text = re.sub(r"\(((?:[^()]|\"[^\"]*\")*)\)", _bracket, text)
    text = re.sub(r"[()]", " ⟦(⟧ ", text)
    for pattern in _FIRMS:
        text = pattern.sub(f" {SITE} ", text)
    text = re.sub(rf"(?<!\d)(\d{{1,2}})\s*-?\s*({_MONTH})(?![{L}])", rf"\1{TIE}\2", text)
    text = re.sub(rf"(\d+)\s*км(?![{L}])", rf"\1{TIE}км", text)
    text = re.sub(r"Героїв\s+146\s+Батальйону\s+ТРО", f"Героїв{TIE}146{TIE}Батальйону{TIE}ТРО", text)
    text = re.sub(rf"(?<=[{L}])\s*-\s+(?=[{UP}][{L}])|(?<=[{L}])\s+-\s*(?=[{UP}][{L}])", "-", text)
    text = re.sub(r"(\d)\s*-\s+(?=\d)", r"\1-", text)
    text = re.sub(rf"(?<![{L}])буд\.?\s*(?=№?\s*\d)|№\s*", " ", text, flags=re.I)
    text = re.sub(rf"(?<![{L}])(вул|пров),", r"\1.", text, flags=re.I)
    return " ".join(text.split())
