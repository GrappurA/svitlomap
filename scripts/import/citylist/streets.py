"""Which listed names each OSM street of one settlement stands for. Pure logic.

OSM writes one street several ways («вулиця Стуса», «вулиця Василя Стуса»): such keys are one
street. It takes every listed name that fits it best and, for a renamed street, the names that
fit what OSM records it was called, unless another street is called so now. A name that could
be either of two streets, or two people's names that fit one street, colour nothing.
"""
from addresses.streets import initials_of, key_of
from citylist.match import points, typed

PLAIN = "вулиця"


def _apart(short, full, listed):
    """Nested names that are two streets: the list prints both («Верхня», «Верхня Берегова»), or
    the extra words hold a number («2-й Кам'янецький», an address typed into the street field)."""
    if any(ch.isdigit() for word in set(full[1]) - set(short[1]) for ch in word):
        return True
    return short != full and short in listed and full in listed


def groups(keys, listed=()):
    """[[key, fullest first]]: keys whose words are nested are spellings of one street.

    listed: keys of the listed names, to keep two streets apart (_apart). A short spelling under
    two different full ones («Франка» under Івана and Петра) stays alone."""
    words = {k: set(k[1]) for k in keys}
    order = sorted(keys, key=lambda k: (-len(k[1]), k))
    found = []
    for key in order:
        homes = [g for g in found if g[0][0] == key[0] and words[key] <= words[g[0]]
                 and not _apart(key, g[0], listed)]
        if len(homes) == 1:
            homes[0].append(key)
        else:
            found.append([key])
    return found


def _best(scores):
    """The names fitting fully; a lone partial fit counts when there is no better one."""
    strong = {n: p for n, p in scores.items() if p > 1}
    return strong or (scores if len(scores) == 1 else {})


def _candidates(group, names, extra):
    """{listed name: score} for one street; extra: keys of its former names.

    Names fitting the current name and names fitting a former one are both the street's."""
    current, former = {}, {}
    for name in names:
        now = max(points(name, k) for k in group)
        if initials_of(name) and not points(name, group[0]):
            now = 0  # the initials contradict the street's full name
        before = max((points(name, k) for k in extra), default=0)
        if now:
            current[name] = now
        if before:
            former[name] = before
    out = _best(former)
    out.update(_best(current))
    initials = {tuple(sorted(initials_of(n))) for n in out} - {()}
    return out if len(initials) <= 1 else {}


def match_streets(names, osm_keys, former=None, aliases=None):
    """({OSM key: (canonical key, {listed names})}, {listed names used}).

    names: listed street names; osm_keys: of the settlement's addresses;
    former: {OSM key: [former OSM names]}; aliases: {OSM name: [listed names]}, by hand."""
    former, aliases = former or {}, aliases or {}
    streets = groups(set(osm_keys), {key_of(name) for name in names})
    by_hand = {key_of(osm): listed for osm, listed in aliases.items()}
    takes = []
    for group in streets:
        extra = {key_of(old) for k in group for old in former.get(k, ())} - set(osm_keys)
        takes.append(_candidates(group, names, extra))

    claims = {}
    for index, found in enumerate(takes):
        for name, score in found.items():
            claims.setdefault(name, []).append((score, index))
    for name, claim in claims.items():
        best = max(score for score, _ in claim)
        winners = [i for score, i in claim if score == best]
        if len(winners) > 1 and typed(name) is None:
            winners = [i for i in winners if streets[i][0][0] == PLAIN] or winners
        if len(winners) != 1:
            winners = []
        for _, index in claim:
            if index not in winners:
                del takes[index][name]

    matched, used = {}, set()
    for index, group in enumerate(streets):
        found = set(takes[index])
        for key in group:
            found.update(n for n in by_hand.get(key, ()) if n in names)
        if not found:
            continue
        used |= found
        for key in group:
            matched[key] = (group[0], found)
    return matched, used
