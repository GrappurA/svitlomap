"""Read a tidied cell (normalize.py) as streets with house lists, and named sites. Pure logic.

VOE writes «вул.Батозька 2-14 вул П.Запорожця 1-4, 9-28, 34 Замостянська 1-9а, 24, Бортняка,
Зодчих». A street is a run of words (with its type and an ordinal such as «2-й» or a bare «2»
before «пров.»); a run of numbers after it is its house list; a street with no numbers is the
whole street. Named sites (schools, firms, housing estates) are cut out first; a site with no
pattern («Педуніверситет») comes out as a street without numbers, and the matcher sorts it out.
Text after a village («с.Агрономічне», «смт.Десна») is not Вінниця and is skipped; «м. Вінниця»
switches back. Пирогове («с.Пирогова») has been part of the city for years and counts as Вінниця.
"""
from __future__ import annotations

import re
from dataclasses import dataclass

_L = "А-ЩЬЮЯҐЄІЇЭЫЁЪа-щьюяґєіїэыёъA-Za-z"
_PREFIX = (r"ТОВ-ПІДПРИЄМСТВО|ТОВ|ПрАТ|ПАТ|ВАТ|ПП|КП(?:\s+ВМР)?|ДП|ВКП|ПМП(?:\s+ВФ)?|ФОП|ЖК|ЖБК|"
           r"ТРЦ|ВНТУ|ПВНЗ|ВК|масив|м-р|р-н|з-д|ринок|склади")
_WORD_PREFIX = r"ТОВ|ПрАТ|ПАТ|ВАТ|ПП|ТРЦ|ПВНЗ|масив|м-р|р-н|з-д|ринок|ВК"
_ALONE = r"ВНТУ|ЛГЗ|ВТК|ГУНП|ВКФ(?:\s+Молокозавод)?|АГНКС(?:\s*№\s*\d+)?|ТЕЦ-\d+|Педуніверситет"
_SITES = [
    re.compile(r"ЗОШ\s*№\s*\d+"),
    re.compile(rf"(?:(?:{_PREFIX})\s*)?\"[^\"¶]*\"?"),
    re.compile(rf"(?<![{_L}])(?:{_WORD_PREFIX})\s+[{_L}][^\s,;]*(?:\s+[{_L}]\.[{_L}]\.)?"),
    re.compile(rf"(?<![{_L}])(?:{_ALONE})(?![{_L}])"),
]
_VILLAGE = re.compile(rf"(?<![{_L}])(смт|с|м)\.\s*([{_L}][{_L}'-]*(?:\s+[{_L}][{_L}'-]+)?)")
_TOKEN = re.compile(
    r"(?P<type>вул\.|пров\.|просп\.|пр\.|пл\.|бульвар|тупик|узвіз|проїзд|шосе|алея)"
    rf"(?![{_L}])"
    rf"|(?P<ord>\d+(?:[-,]\d+)*-(?:й|а|го|ша|га|тя|ій)(?![{_L}]))"
    rf"|(?P<word>\d+-[{_L}]{{3,}}|[{_L}][{_L}'-]*\.?)"
    rf"|(?P<house>\d+(?:[{_L}](?![{_L}]))?(?:/\d+(?:[{_L}](?![{_L}]))?)?)"
    r"|(?P<dash>-)|(?P<comma>,)|(?P<stop>[;.])")
TYPE_OF = {"вул.": "вулиця", "пров.": "провулок", "просп.": "проспект", "пр.": "пр",
           "пл.": "площа", "бульвар": "бульвар", "тупик": "тупик", "узвіз": "узвіз",
           "проїзд": "проїзд", "шосе": "шосе", "алея": "алея"}
_PREFIX_TYPES = {"провулок", "проїзд", "тупик", "пр"}


@dataclass
class Entry:
    name: str           # words as VOE wrote them, ordinal first: «2-й Стеценка»
    kind: str | None    # street type from TYPE_OF values, None if not written
    houses: str | None  # house list text, None for a whole street


def cut_sites(text):
    """(text with sites replaced by «;», [site names])."""
    sites = []
    for pattern in _SITES:
        def take(match):
            sites.append(" ".join(match.group().split()).strip(" ,"))
            return " ; "
        text = pattern.sub(take, text)
    return text, [s for s in sites if s]


# Villages that are now part of the city: inside OSM's Вінниця boundary, with their streets
# among the city's addresses («с.Пирогова, вул.Корольова, вул.О.Гончара»).
CITY_VILLAGES = ("Пирогов",)


def _in_city(kind, name):
    return (kind == "м" and name.startswith("Вінниц")) or name.startswith(CITY_VILLAGES)


CELL = "¶"  # between two cells of the same subqueue: a village's scope ends there


def city_parts(text, default):
    """[(piece in Вінниця, "village" or "cell": what came right before it)].

    default: whether a cell starts in Вінниця. A village runs to the next «м. Вінниця», the
    next village or the end of its cell."""
    parts, start, inside, cut = [], 0, default, "cell"
    for match in re.finditer(rf"{_VILLAGE.pattern}|{CELL}", text):
        if inside:
            parts.append((text[start:match.start()], cut))
        if match.group() == CELL:
            cut, inside = ("cell" if inside else "village"), inside or default
        else:
            cut = "village"
            inside = _in_city(match.group(1), match.group(2))
        start = match.end()
    if inside:
        parts.append((text[start:], cut))
    return parts


class _Reader:
    def __init__(self):
        self.entries = []
        self._reset()

    def _reset(self):
        self.kind, self.ordinal, self.words, self.houses = None, None, [], []

    def flush(self):
        if self.words:
            name = " ".join(([self.ordinal] if self.ordinal else []) + self.words)
            houses = "".join(self.houses).strip(" ,-") or None
            self.entries.append(Entry(name, self.kind, houses))
        elif self.houses and self.entries and self.entries[-1].houses is not None:
            extra = "".join(self.houses).strip(" ,-")  # a list continued after a site
            if extra:
                self.entries[-1].houses += "," + extra
        self._reset()

    def read(self, tokens, finish=True):
        for index, (kind, value) in enumerate(tokens):
            after = tokens[index + 1] if index + 1 < len(tokens) else (None, None)
            before = tokens[index - 1][0] if index else None
            if kind == "type":
                street_type = TYPE_OF[value]
                if street_type == "шосе" and self.words and not self.houses:
                    # written after its one-word name: «Сабарівське шосе»; words before that
                    # are another street («вул. Миколи Амосова Хмельницьке шосе»)
                    last = self.words.pop()
                    self.flush()
                    self.kind, self.words = "шосе", [last]
                    continue
                if self.words or self.houses:
                    self.flush()
                self.kind = street_type
            elif kind == "ord":
                if self.words or self.houses:
                    self.flush()
                self.ordinal = value if value.endswith(("й", "а", "го", "ша", "га", "тя", "ій")) \
                    else value + "-й"
            elif kind == "house":
                ordinal = after == ("type", "пров.") or (
                    after[0] == "type" and TYPE_OF[after[1]] in _PREFIX_TYPES)
                if (ordinal and before not in ("comma", "dash") and (self.houses or not self.words)
                        and "/" not in value and not value[-1].isalpha()):
                    if self.words or self.houses:
                        self.flush()
                    self.ordinal = value + "-й"
                elif self.kind and not self.words and after[0] == "word":
                    self.words.append(value)  # «вул. 20 Березня»
                elif self.words or self.houses or self.entries:
                    if self.houses and self.houses[-1] not in ",-":
                        self.houses.append(",")  # «4-34 36-44»
                    self.houses.append(value)
            elif kind in ("dash", "comma"):
                if self.houses:
                    self.houses.append("-" if kind == "dash" else ",")
                elif kind == "comma" and self.words and after[0] != "house":
                    self.flush()  # «Бортняка, Зодчих»
            elif kind == "stop":
                if self.houses or (self.words and value == ";"):
                    self.flush()
            else:  # word
                if self.houses:
                    self.flush()
                self.words.append(value)
        if finish:
            self.flush()
        return self.entries


def tokens_of(text):
    out = []
    for match in _TOKEN.finditer(text):
        kind = match.lastgroup
        out.append((kind, match.group().replace(" ", "")))
    return out


def read_entries(cells, in_city=True):
    """(entries, sites) of the normalized cells of one subqueue run, in order.

    in_city: whether a cell starts in Вінниця (ВМЕМ) or not (ВЦЕМ, where only «м. Вінниця» is)."""
    text, sites = cut_sites(f" {CELL} ".join(cells))
    reader = _Reader()
    for part, cut in city_parts(text, in_city):
        if cut == "village" or not (reader.houses and reader.houses[-1] in ",-"):
            reader.flush()  # a list broken over two cells («2-» | «4») goes on
        reader.read(tokens_of(part), finish=False)
    reader.flush()
    return reader.entries, sites
