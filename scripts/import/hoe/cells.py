"""Tidy the four cells of one row of HOE's table. Pure logic.

- A wrapped name is joined with a space, or directly after a hyphen («Вербка-» + «Мурована»).
- A street type glued to its name («проїздМиру», «пр.Миру») gets a space; «проїздд» is HOE's
  typo for «проїзд».
- A house list is split on commas. A part that only qualifies a house («корп.1», «к.1», «п.2»,
  «під.1», «буд.4») joins the house before it: «18/2,п.1» is «18/2 п.1».
"""
import re

_GLUED = re.compile(r"^(проїзд|майдан|масив|сквер|станція|шосе|бул\.|пр\.|пл\.)(?=[А-ЯҐЄІЇ0-9])")
_QUALIFIER = re.compile(r"(корп|кор|к|під|п|буд)\.\s*\d+[^\W\d_]?")
_SUBQUEUE = re.compile(r"([1-6]\.[12])\.?\s*підчерга")


def join_lines(text, glue="-"):
    """One line from a wrapped cell; no space after a line that ends in a `glue` character."""
    joined = ""
    for line in (part.strip() for part in text.split("\n")):
        if joined and joined[-1] not in glue:
            joined += " "
        joined += line
    return " ".join(joined.split())


def settlement(cell):
    return join_lines(cell)


def street(cell):
    name = re.sub(r"^проїздд(?=\s)", "проїзд", join_lines(cell))
    return _GLUED.sub(r"\1 ", name)


def houses(cell):
    """[house] as written, spaces around «/» and «-» and before a letter removed."""
    found = []
    for part in re.split(r"[,;]", join_lines(cell, glue="-/")):
        part = re.sub(r"\s*([/-])\s*", r"\1", part.strip())
        part = re.sub(r"(\d) (?=[^\W\d_](?![\w.]))", r"\1", part)  # «1/1 А», «1 З»
        if part in ("", "-"):
            continue
        if found and _QUALIFIER.fullmatch(part):
            # «3, 3, корп.1, 3, корп.2»: the qualifier belongs to the «3» just before it.
            previous = found.pop()
            part = f"{previous} {part}"
        found.append(part)
    return found


def subqueue(cell):
    match = _SUBQUEUE.fullmatch(join_lines(cell))
    if not match:
        raise ValueError(f"not a підчерга: {cell!r}")
    return match.group(1)
