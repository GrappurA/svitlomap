"""Street names of the company's page, the city register and OSM -> one form. Pure logic.

«вул. ШИПИНСЬКИЙ ПРОВ.1», «1 провул.Шипинський» and «Шипинський пров.1» are all «1-й провулок
Шипинський», which the shared matching (citylist/) reads. The page prints a street's former name in
brackets; it is left out, since another street may be called so now.
A «завулок» has no type of its own in the matcher, and «завулок Боштана» would then take the list
of «вулиця Боштана». It is matched as a «тупик», as the page itself calls some («4-Й ТУПІК»), and
shown and found as «завулок» (shown_entry).
"""
import re

_KINDS = [("провулок", r"провулок|провул|пров"), ("проїзд", r"проїзд|проізд|проезд"),
          ("тупик", r"завулок|завул|тупик|тупік|туп"), ("проспект", r"проспект|просп|пр"),
          ("бульвар", r"бульвар|бульв"), ("площа", r"площа|пл"), ("узвіз", r"узвіз"),
          ("шосе", r"шосе"), ("вулиця", r"вулиця|вул")]
_KIND = re.compile("|".join(rf"(?P<k{i}>(?<![\w'])(?:{words})(?![^\W\d_]|'))\.?"
                            for i, (_, words) in enumerate(_KINDS)), re.I)
_ORDINAL = re.compile(r"(?<![\w-])(\d+)(?:\s*-\s*(?:й|ий|ій|а|я|ша|га|тя|та))?(?![\w-])", re.I)
_NUMBERED = {"провулок", "проїзд", "тупик"}
_LATIN = str.maketrans("ABCEHIKMOPTXaceiopxy", "АВСЕНІКМОРТХасеіорху")
_MONTH = re.compile(r"\d+ (?:січня|лютого|березня|квітня|травня|червня|липня|серпня|вересня|"
                    r"жовтня|листопада|грудня)", re.I)


def _case(word):
    """«САЛТИКОВА-ЩЕДРІНА» -> «Салтикова-Щедріна»; a word not all in capitals stays."""
    if len(word) < 2 or not word.isupper():
        return word
    return "-".join(part[:1] + part[1:].lower() for part in word.split("-"))


def street_name(text):
    text = re.sub(r"[’ʼ‘`]", "'", text).translate(_LATIN)        # «Чернiвецька» with a Latin i
    text = re.sub(r"\(.*?(\)|$)", " ", text)
    text = re.sub(r"\.(?=\S)", ". ", text)                       # «О.Гончара», «І.ПРОВ2»
    text = re.sub(r"([^\W\d_])(\d)", r"\1 \2", text)             # «ПРОВ2», «ПРИМІСЬКА5»
    kinds = [_KINDS[int(m.lastgroup[1:])][0] for m in _KIND.finditer(text)]
    # «вул. … ПРОВ.»: the page puts «вул.» before everything, so another type is the real one
    kind = next((k for k in kinds if k != "вулиця"), "вулиця")
    rest = " ".join(_KIND.sub(" ", text).split())
    first = ""
    if kind in _NUMBERED and not _MONTH.search(rest):
        numbers = _ORDINAL.findall(rest)
        if len(set(numbers)) == 1:
            first = f"{numbers[0]}-й "
            rest = " ".join(_ORDINAL.sub(" ", rest).split())
    return f"{first}{kind} " + " ".join(_case(w) for w in rest.split() if w != ".")


def shown_entry(entry):
    """A streets.json entry for people: «тупик», «Плосківський тупик» is «завулок», «Плосківський»."""
    if entry["type"] != "тупик":
        return entry
    name = " ".join(re.sub(r"(?<!\w)тупик(?!\w)", " ", entry["name"]).split())
    search = " ".join(sorted({*entry["search"].split(), "завулок"}))
    return {**entry, "type": "завулок", "name": name, "search": search}
