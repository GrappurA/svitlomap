"""One settlement's tokens -> streets with houses, whole streets, and unread pieces. Pure logic.

A street is a run of words, with its ordinal («2-й») and type; the numbers after it, up to the
next words or full stop, are its houses. A street with no numbers is the whole street. Nothing is
guessed: numbers with no street right before them, and everything unclear, become `unread`.

Types: a type written at the street is kept. In a run («вул. Довга, Кленова») the next streets get
it only when their ending fits; genitive names («П.Мирного») never take «пров.» from a run,
because the document goes on listing plain streets after a «пров.».
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

from poe.normalize import L, TIE
from poe.tokens import tokens, type_of

AFTER_NAME = {"узвіз", "шосе", "майдан", "бульвар", "проїзд"}  # «Х.Шосе», «Подільський узвіз»
NUMBERS = ("house", "range", "odd")
_MASCULINE = re.compile(r"(?:ий|ій)$")
_JUNK = re.compile(r"^(?:Полт|Невідомо|Резерв .*|Музей .*)$|[А-ЯҐЄІЇ]{4}")
SHORT = {("К.", "шосе"): "Київське"}  # the document writes both «К.Шосе» and «Київське шосе»
_NOT_A_NAME = re.compile(rf"^(?:[{L}]{{1,2}}\.?|[а-щьюяґєії'-]+)$")


@dataclass
class Entry:
    name: str
    kind: str | None          # street type, None when not given or doubtful
    houses: list = field(default_factory=list)  # as written
    ranges: list = field(default_factory=list)  # as written, «1-23»
    old_name: str | None = None
    from_run: bool = False    # the type was written at an earlier street of the run

    @property
    def whole(self):
        return not self.houses and not self.ranges


def run_kind(run, name):
    """The type a street takes from the type written earlier in the run, or None."""
    last = name.split()[-1]
    if run == "вулиця":
        return None if _MASCULINE.search(last) else run
    if run == "провулок":
        return run if _MASCULINE.search(last) else None
    return None


def list_goes_on(items):
    """Whether two or more numbers follow a stop: «2, 2а,7; 3,1; вул. …» is one list. A single
    number is not taken: «10; 6.Хорольський»."""
    count = 0
    for kind, _, _ in items:
        if kind in NUMBERS:
            count += 1
        elif kind != "comma":
            break
    return count > 1


class Reader:
    def __init__(self):
        self.entries, self.unread = [], []
        self.run, self.ordinals = None, []
        self._clear()

    def _clear(self):
        self.kind, self.words, self.houses, self.ranges = None, [], [], []
        self.old, self.bad, self.done, self.closed = None, [], False, False

    def report(self, reason, text):
        self.unread.append((reason, text))

    def _name(self):
        name = " ".join(self.words).replace(TIE, " ")
        return re.sub(r"\.(?=\S)", ". ", name)

    def flush(self):
        name = self._name()
        name = SHORT.get((name, self.kind), name)
        numbers = self.houses + self.ranges
        if not name:
            if numbers or self.bad:
                self.report("numbers without a street", ", ".join(numbers + self.bad))
            self._clear()
            return
        if len(self.words) == 1 and re.fullmatch(r"\d+-\S+", name):
            self.ordinals.append((name, self.kind))  # «1-й, 2-й Прорізний»
            self._clear()
            return
        if self._unusable(name):
            self.report("not a street name", " ".join([name, ", ".join(numbers + self.bad)]).strip())
        elif self.bad and not numbers:
            self.report("houses not readable", f"{name}: {', '.join(self.bad)}")
        else:
            for piece in self.bad:
                self.report("house not readable", f"{name}: {piece}")
            self._add(name, numbers)
        self._clear()

    def _add(self, name, numbers):
        if self.kind:
            kind = self.kind
        else:
            kind = run_kind(self.run, name)
            if kind is None:
                self.run = None  # the run is broken: later streets do not take its type either
        rest = re.sub(r"^\d+-\S+\s+", "", name)
        if rest != name and not numbers:
            for ordinal, _ in self.ordinals:
                self.entries.append(Entry(f"{ordinal} {rest}", kind,
                                          from_run=not self.kind))
            self.ordinals = []
        self.entries.append(Entry(name, kind, self.houses, self.ranges, self.old,
                                  bool(kind and not self.kind)))

    def _unusable(self, name):
        if self.kind == "шосе" and re.fullmatch(r"[А-Я]\.", name):
            return False  # «Х.Шосе»
        if name == "Яр":
            return False  # вулиця Яр, the only street of so few letters
        words = name.split()
        plain = [w for w in words if not _NOT_A_NAME.match(w)]
        return (not plain or len(words) > 5 or _JUNK.search(name)
                or all(w.isupper() and len(w) > 1 and w != "АТО" for w in plain))

    def read(self, text):
        items = tokens(text)
        for index, item in enumerate(items):
            after = items[index + 1] if index + 1 < len(items) else (None, "", False)
            if item[0] == "stop" and self.houses and list_goes_on(items[index + 1:]):
                continue
            getattr(self, "_on_" + item[0])(item[1], item[2], after)
        self.flush()
        for ordinal, _ in self.ordinals:
            self.report("not a street name", ordinal)
        self.ordinals = []
        return self

    def _numbers(self):
        return self.houses or self.ranges or self.bad

    def _start_word(self):
        """Close the street before a new word, when that street is complete."""
        if self._numbers() or self.done or self.closed:
            self.flush()

    def _on_type(self, value, spaced, after):
        kind = type_of(value)
        if self.words and not self._numbers() and not self.closed:
            if len(self.words) == 1 and re.fullmatch(r"\d+-\S+", self.words[0]):
                self.words.append(value.rstrip(".").capitalize())  # «3-й Проспект» is the name
                self.done = True
                return
            if kind in AFTER_NAME and after[0] not in ("word", "ord", "type"):
                self.kind, self.done = kind, True
                return
        self.flush()
        self.kind = self.run = kind

    def _on_ord(self, value, spaced, after):
        if self.words or self._numbers():
            self.flush()
        self.words.append(value)

    def _on_word(self, value, spaced, after):
        if self._numbers() and re.fullmatch(r"[а-яґєії]", value):
            self.bad.append(value)  # «10,б,10в»
            return
        self._start_word()
        self.words.append(value)

    def _on_old(self, value, spaced, after):
        if self.words and not self._numbers():
            self.old, self.done = value.strip("‹›").replace(TIE, " "), True

    def _number(self, target, value, spaced):
        if self.closed and self.closed == "." and spaced and not self._numbers():
            self.closed = False  # «пров.Рибальський. 16, 16а»
        elif self.closed:
            # «Підгірна ;12, 14», «Михайличенка.114/25, 115»: not certain whose numbers these are
            target = self.bad
        target.append(value)

    def _on_house(self, value, spaced, after):
        self._number(self.houses, value, spaced)

    def _on_range(self, value, spaced, after):
        self._number(self.ranges, value, spaced)

    def _on_odd(self, value, spaced, after):
        self._number(self.bad, value.strip("⟦⟧"), spaced)

    def _on_other(self, value, spaced, after):
        self._number(self.bad, value, spaced)

    def _on_comma(self, value, spaced, after):
        if self.closed:
            return
        if self.words and not self._numbers() and after[0] not in NUMBERS:
            self.flush()

    def _on_dash(self, value, spaced, after):
        if after[0] not in NUMBERS:
            if self.words and not self._numbers():
                self.bad.append("- (no houses after the dash)")
            elif self._numbers():
                self.bad.append("-")

    def _on_stop(self, value, spaced, after):
        if self.words or self._numbers():
            if after[0] not in NUMBERS:
                self.flush()
            elif not self.closed:
                if self._numbers():
                    self.flush()
                else:
                    self.closed = value

    def _on_site(self, value, spaced, after):
        self.flush()
