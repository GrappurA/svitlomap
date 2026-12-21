"""Which town or village each part of a row is about. Pure logic.

Marked names («с.Щербані», «м. Полтава:», «с Гожули») always switch. In the villages' rows the
«с.» is often left out («…, Шостаки вул. Залізнична»), so the names in UNMARKED switch too, but
only right after a comma, a full stop or another settlement. One standing inside a street name
(«Соборна Горбанівка») makes the rest doubtful until the next settlement.
"""
import re

from poe.normalize import L, SITE, UP

UNMARKED = [
    "Абазівка", "Андріївка", "Бережне", "Брунівка", "Буланово", "Бурти", "Біологічне", "Валок",
    "Васильці", "В. Вільшана", "В. Паськівка", "В. Тростянець", "Витівка", "Вовківка", "Глухово",
    "Говтвянчик", "Гожули", "Головач", "Гонтрарі", "Горбанівка", "Гутирівка", "Долина", "Дудникове",
    "Зорівка", "Зінці", "Карпусі", "Квіткове", "Келебердівка", "Клюшники", "Кукленці",
    "Курилехівка", "Кучмівка", "Лаврики", "Лукіщено", "М. Тростянець", "Макарці", "Марївка",
    "Мильці", "Михайлики", "Н. Вільшана", "Н. Млини", "Нестеренки", "П. Балка", "Пальчиківка",
    "Паськівка", "Полтавці", "Розсошенці", "Сапожино", "Соломахівка", "Сосідки", "Степанівка",
    "Ступки", "Супрунівка", "Терешки", "Тернівщина", "Трирогово", "Тютюнники", "Циганське",
    "Червоний кут", "Ч. Долина", "Чорноглазівка", "Шмиглі", "Шостаки", "Щербані", "Яновщина",
    "Янківка", "Яц. Слобідка"]
_TWO_WORDS = "Вільховий Ріг|Малі Шевченки|Червоний кут"
_NAME = rf"(?:{_TWO_WORDS}|(?:[{UP}][{L}]?\.\s*)?[{UP}][{L}'-]+)"
_MARKED = rf"(?<![{L}\d‿-])(?:(?:смт|с|м)\.\s*|[см]\s+)(?P<marked>{_NAME})(?:\s*‹[^›]*›)?"
_BARE = "|".join(re.escape(n).replace(r"\ ", r"\s*") for n in sorted(UNMARKED, key=len, reverse=True))
_ANY = re.compile(rf"{_MARKED}|(?<![{L}'-])(?P<bare>{_BARE})(?![{L}'-])")
_MARKED_ONLY = re.compile(_MARKED)
DOUBT = "?"


def split(text, default, bare_names):
    """[(settlement, or None before the first one, or DOUBT; its text)]."""
    parts, name, start = [], default, 0
    for match in (_ANY if bare_names else _MARKED_ONLY).finditer(text):
        found = match.group("marked")
        between = text[start:match.start()]
        if found is None:
            found = match.group("bare")
            before = between.rstrip()
            fresh = not before or before[-1] in f",.;:{SITE}"
            if not fresh or re.search(rf"(?<![{L}])(?:вул|пров)\.$", before):
                found = DOUBT
        parts.append((name, between))
        start = match.start() if found == DOUBT else match.end()
        name = re.sub(r"\.\s*", ". ", found)
    parts.append((name, text[start:]))
    return [(n, t.strip(" ,.;:")) for n, t in parts if t.strip(" ,.;:") or n not in (None, default)]
